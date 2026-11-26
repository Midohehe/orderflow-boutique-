// Extracts a reviewable order draft from an image, then atomically creates it
// only after the signed-in user confirms the corrected fields.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { chatCompletions, getAiConfig, getAiModel } from "../_shared/ai-client.ts";
import { type CatalogProduct, findProduct, normAr, parseOrderText } from "../_shared/order-text-parser.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Product = CatalogProduct;
type RawItem = Record<string, unknown>;

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

function cleanText(value: unknown, max = 300) {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function cleanPhone(value: unknown) {
  return String(value ?? "").replace(/[^0-9+]/g, "").replace(/(?!^)\+/g, "").slice(0, 20);
}

function matchItems(rawItems: RawItem[], catalog: Product[]) {
  return rawItems.slice(0, 50).map((item) => {
    const requestedId = cleanText(item.product_id, 80);
    const nameRaw = cleanText(item.product_name, 200);
    const product = catalog.find((candidate) => candidate.id === requestedId) || findProduct(nameRaw, catalog);
    const colorRaw = cleanText(item.selected_color, 100);
    const sizeRaw = cleanText(item.selected_size, 100);
    const selectedColor = product && colorRaw ? (product.colors || []).find((color) => normAr(color) === normAr(colorRaw)) || null : null;
    const selectedSize = product && sizeRaw ? (product.sizes || []).find((size) => normAr(size) === normAr(sizeRaw)) || null : null;
    const quantity = Math.max(1, Math.min(999, Math.floor(Number(item.quantity) || 1)));
    const extractedPrice = Number(item.unit_price);
    const unitPrice = Number.isFinite(extractedPrice) && extractedPrice > 0 ? extractedPrice : Number(product?.price || 0);
    return {
      product_id: product?.id || null,
      product_name: product?.name || nameRaw,
      selected_color: selectedColor,
      selected_size: selectedSize,
      quantity,
      unit_price: unitPrice,
      matched: Boolean(product),
    };
  });
}

async function extractWithAi(image: string, catalog: Product[]) {
  const hints = catalog.map((product) => {
    const variants = [...(product.colors || []), ...(product.sizes || [])].join("، ");
    return `- id=${product.id} | ${product.name} | السعر ${product.price}${variants ? ` | المتغيرات: ${variants}` : ""}`;
  }).join("\n");
  const model = Deno.env.get("AI_VISION_MODEL") || getAiModel("google/gemini-2.5-flash");
  const response = await chatCompletions({
    model,
    ...(model === "gpt-6-luna" || model === "gpt-6-sol" ? { reasoning_effort: "none" } : {}),
    temperature: 0,
    messages: [
      {
        role: "system",
        content: `اقرأ صورة طلب متجر بدقة. لا تخمّن البيانات غير الظاهرة. أعد النتيجة عبر save_order فقط.
طابق كل منتج مع القائمة وأعد product_id عند وجود تطابق واضح. السعر المطلوب هو سعر القطعة وليس الإجمالي.
قائمة منتجات هذا المتجر:
${hints || "(لا توجد منتجات)"}`,
      },
      { role: "user", content: [{ type: "text", text: "استخرج اسم العميل والهاتف والمدينة والعنوان والتوصيل وكل المنتجات والمتغيرات والكميات والأسعار." }, { type: "image_url", image_url: { url: image } }] },
    ],
    tools: [{
      type: "function",
      function: {
        name: "save_order",
        description: "Return only fields that are visible in the image.",
        parameters: {
          type: "object",
          properties: {
            customer_name: { type: "string" }, phone: { type: "string" }, city: { type: "string" }, address: { type: "string" }, shipping_fee: { type: "number" },
            items: { type: "array", items: { type: "object", properties: { product_id: { type: "string" }, product_name: { type: "string" }, selected_color: { type: "string" }, selected_size: { type: "string" }, quantity: { type: "integer" }, unit_price: { type: "number" } }, required: ["product_name", "quantity"] } },
          },
          required: ["items"],
        },
      },
    }],
    tool_choice: { type: "function", function: { name: "save_order" } },
  });
  if (!response.ok) {
    console.error("image AI provider failed", response.status);
    throw new Error("خدمة الذكاء الاصطناعي غير متاحة حاليًا");
  }
  const body = await response.json();
  const argumentsText = body?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  if (!argumentsText) throw new Error("لم يتمكن الذكاء الاصطناعي من قراءة بيانات الطلب");
  try {
    return JSON.parse(argumentsText) as Record<string, unknown>;
  } catch {
    throw new Error("أعاد الذكاء الاصطناعي نتيجة غير مكتملة");
  }
}

function buildReviewDraft(fields: Record<string, unknown>, catalog: Product[]) {
  const rawItems = Array.isArray(fields.items) ? fields.items.filter((item) => item && typeof item === "object") as RawItem[] : [];
  const items = matchItems(rawItems, catalog);
  const warnings: string[] = [];
  if (!cleanText(fields.customer_name)) warnings.push("اسم العميل غير واضح");
  if (cleanPhone(fields.phone).replace(/\D/g, "").length < 8) warnings.push("رقم الهاتف غير واضح أو ناقص");
  if (!cleanText(fields.city)) warnings.push("المدينة أو المنطقة غير واضحة");
  if (!items.length) warnings.push("لم يتم العثور على منتجات في الصورة");
  items.forEach((item, index) => {
    if (!item.matched) warnings.push(`المنتج في السطر ${index + 1} غير مرتبط بمنتج من المتجر`);
    if (item.unit_price <= 0) warnings.push(`سعر المنتج في السطر ${index + 1} غير واضح`);
  });
  return {
    draft: {
      request_id: crypto.randomUUID(),
      customer_name: cleanText(fields.customer_name, 160),
      phone: cleanPhone(fields.phone),
      city: cleanText(fields.city, 160),
      address: cleanText(fields.address, 500),
      shipping_fee: Math.max(0, Number(fields.shipping_fee) || 0),
      items,
    },
    warnings: [...new Set(warnings)],
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token || token === authHeader) return json({ error: "يجب تسجيل الدخول" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    const userId = userData.user?.id;
    if (userError || !userId) return json({ error: "انتهت جلسة الدخول؛ سجل الدخول مرة أخرى" }, 401);

    const body = await req.json();
    const action = body?.action === "create" ? "create" : "extract";
    const storeId = cleanText(body?.store_id, 80);
    if (!/^[0-9a-f-]{36}$/i.test(storeId)) return json({ error: "اختر متجرًا صحيحًا" }, 400);
    const { data: allowed, error: accessError } = await userClient.rpc("has_store_access", { _store_id: storeId });
    if (accessError || !allowed) return json({ error: "ليست لديك صلاحية إنشاء طلبات في هذا المتجر" }, 403);

    const { data: store, error: storeError } = await admin.from("stores").select("id,owner_id").eq("id", storeId).maybeSingle();
    if (storeError || !store) return json({ error: "المتجر غير موجود" }, 404);

    const { data: productRows, error: productError } = await admin.from("products").select("id,name,price,colors,sizes").eq("owner_id", store.owner_id).eq("store_id", storeId).eq("is_visible", true).is("deleted_at", null).order("name").limit(500);
    if (productError) return json({ error: "تعذر تحميل منتجات المتجر" }, 500);
    const catalog = (productRows || []).map((product) => ({ ...product, price: Number(product.price), colors: product.colors || [], sizes: product.sizes || [] })) as Product[];

    if (action === "extract") {
      const image = typeof body?.image === "string" ? body.image : "";
      const ocrText = typeof body?.ocr_text === "string" ? body.ocr_text.trim().slice(0, 20_000) : "";
      if (image && (!image.startsWith("data:image/") || image.length > 4_500_000)) return json({ error: "صيغة الصورة أو حجمها غير صالح" }, 413);
      let fields: Record<string, unknown> | null = null;
      let parseMethod: "ai" | "ocr_fallback" = "ai";
      if (image) {
        if (!getAiConfig().apiKey) return json({ error: "مفتاح خدمة الذكاء الاصطناعي غير مفعّل", hint: "أضف AI_API_KEY إلى أسرار Supabase" }, 503);
        try {
          fields = await extractWithAi(image, catalog);
        } catch (error) {
          if (!ocrText) return json({ error: error instanceof Error ? error.message : "تعذر تحليل الصورة بالذكاء الاصطناعي", hint: "سيجرب النظام OCR الاحتياطي تلقائيًا" }, 503);
        }
      }
      if (!fields && ocrText) {
        const parsed = parseOrderText(ocrText, catalog);
        if (!parsed) return json({ error: "لم يتم التعرف على بيانات طلب واضحة من الصورة" }, 422);
        fields = parsed as unknown as Record<string, unknown>;
        parseMethod = "ocr_fallback";
      }
      if (!fields) return json({ error: "أرسل صورة صالحة" }, 400);
      const review = buildReviewDraft(fields, catalog);
      return json({ ok: true, mode: "review", ...review, parse_method: parseMethod, catalog });
    }

    const draft = body?.draft;
    if (!draft || typeof draft !== "object") return json({ error: "بيانات المراجعة غير مكتملة" }, 400);
    let cityMatch: Record<string, unknown> = {};
    const city = cleanText(draft.city, 160);
    const address = cleanText(draft.address, 500);
    if (city || address) {
      try {
        const matchResponse = await fetch(`${url}/functions/v1/match-city`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${serviceKey}` }, body: JSON.stringify({ city, address, owner_id: store.owner_id }) });
        if (matchResponse.ok) cityMatch = await matchResponse.json();
      } catch (error) {
        console.error("image order city match failed", error);
      }
    }
    const payload = { ...draft, city, address, matched_zone_id: cityMatch.zone_id ?? null, matched_area_id: cityMatch.area_id ?? null, matched_zone_name: cityMatch.zone_name ?? null, matched_area_name: cityMatch.area_name ?? null };
    const { data: result, error: createError } = await admin.rpc("create_image_order_from_review", { _store_id: storeId, _actor_id: userId, _draft: payload });
    if (createError) {
      console.error("create reviewed image order failed", createError.code);
      const safeMessage = createError.message.includes("image_order_") ? createError.message.replace(/^.*image_order_/, "") : "تعذر إنشاء الطلب؛ راجع الحقول وحاول مرة أخرى";
      return json({ error: safeMessage }, 422);
    }
    return json({ ok: true, mode: "created", order: result });
  } catch (error) {
    console.error("extract-order-from-image failed", error);
    return json({ error: "حدث خطأ أثناء معالجة الصورة؛ حاول مرة أخرى" }, 500);
  }
});
