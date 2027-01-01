import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function cleanKey(raw?: string): string {
  if (!raw) return "";
  // Keep only base64url characters; strip quotes, commas, whitespace, padding
  return raw.replace(/[^A-Za-z0-9_-]/g, "");
}
const VAPID_PUBLIC_RAW = Deno.env.get("VAPID_PUBLIC_KEY") || "";
const VAPID_PRIVATE_RAW = Deno.env.get("VAPID_PRIVATE_KEY") || "";
const VAPID_PUBLIC = cleanKey(VAPID_PUBLIC_RAW);
const VAPID_PRIVATE = cleanKey(VAPID_PRIVATE_RAW);
console.log("VAPID key lengths", { pub: VAPID_PUBLIC.length, priv: VAPID_PRIVATE.length, rawPub: VAPID_PUBLIC_RAW.length });

// Sanitize subject: strip spaces, angle brackets, ensure mailto: or https:// prefix
function normalizeSubject(raw?: string): string {
  const fallback = "mailto:admin@example.com";
  if (!raw) return fallback;
  let s = raw.trim().replace(/[<>]/g, "").replace(/\s+/g, "");
  if (!s) return fallback;
  if (s.startsWith("mailto:") || s.startsWith("https://") || s.startsWith("http://")) return s;
  if (s.includes("@")) return `mailto:${s}`;
  return `https://${s}`;
}
const VAPID_SUBJECT = normalizeSubject(Deno.env.get("VAPID_SUBJECT"));

let vapidReady = false;
let vapidError: string | null = null;
try {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);
  vapidReady = true;
} catch (e: any) {
  vapidError = String(e?.message || e);
  console.error("VAPID init failed:", vapidError);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!vapidReady) {
    return new Response(JSON.stringify({ error: "vapid_invalid", detail: vapidError, pubLen: VAPID_PUBLIC.length, privLen: VAPID_PRIVATE.length }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
  try {
    const body = await req.json();
    // { store_id?, user_id?, title, body, url?, image?, tag? }
    const { store_id, user_id, title, body: msgBody, url, image, tag } = body;
    if (!title) {
      return new Response(JSON.stringify({ error: "title required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Internal functions call with the service role key. Anyone else is a signed-in
    // merchant, who may only notify a store they have access to.
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (token !== Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) {
      const deny = (error: string, status: number) =>
        new Response(JSON.stringify({ error }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const { data: { user }, error: authError } = await admin.auth.getUser(token);
      if (authError || !user) return deny("unauthorized", 401);
      if (!store_id || user_id) return deny("store_id required", 400);
      if (url && !/^\/(?![/\\])/.test(String(url))) return deny("invalid url", 400);
      const caller = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: allowed, error: accessError } = await caller.rpc("has_store_access", { _store_id: store_id });
      if (accessError) throw accessError;
      if (!allowed) return deny("forbidden", 403);
    } else if (!store_id && !user_id) {
      return new Response(JSON.stringify({ error: "store_id or user_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // If store_id, check store has push_enabled
    if (store_id) {
      const { data: store } = await admin.from("stores").select("push_enabled, owner_id").eq("id", store_id).maybeSingle();
      if (!store?.push_enabled) {
        return new Response(JSON.stringify({ ok: true, skipped: "push_disabled" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    let query = admin.from("push_subscriptions").select("*");
    if (user_id) query = query.eq("user_id", user_id);
    else if (store_id) {
      // Get store owner + members and send to all their subscriptions
      const { data: store } = await admin.from("stores").select("owner_id").eq("id", store_id).maybeSingle();
      if (!store) {
        return new Response(JSON.stringify({ error: "store_not_found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      query = query.eq("user_id", store.owner_id);
    }
    const { data: subs, error } = await query;
    if (error) throw error;
    if (!subs || subs.length === 0) {
      return new Response(JSON.stringify({ ok: true, sent: 0 }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const payload = JSON.stringify({ title, body: msgBody || "", url: url || "/dashboard", image, tag });
    let sent = 0; let removed = 0;
    await Promise.all(subs.map(async (s: any) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload,
          { TTL: 3600, urgency: "high", topic: tag?.toString().slice(0, 32) }
        );
        sent++;
      } catch (err: any) {
        const code = err?.statusCode;
        const details = String(err?.body || err?.message || "").toLowerCase();
        const staleVapid = code === 403 && details.includes("vapid credentials") && details.includes("do not correspond");
        if (code === 404 || code === 410 || staleVapid) {
          await admin.from("push_subscriptions").delete().eq("id", s.id);
          removed++;
        } else {
          console.error("push error", code, err?.body || err?.message);
        }
      }
    }));

    return new Response(JSON.stringify({ ok: true, sent, removed }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e?.message || e) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});