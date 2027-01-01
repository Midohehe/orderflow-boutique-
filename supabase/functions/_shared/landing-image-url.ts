/**
 * Landing image URLs for landing-ssr (Deno). Mirrors src/lib/landingImageUrl.ts.
 * Supabase image transformation (render/image) is not enabled and answers 403,
 * so originals are served through the edge-cached `/cdn/img` proxy.
 */

const SUPABASE_PUBLIC_OBJECT =
  /^(https:\/\/[^/]+)\/storage\/v1\/object\/public\/(.+)$/i;

const SUPABASE_STORAGE =
  /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\//i;

export function wrapLandingCdnUrl(supabaseUrl: string, publicHost?: string | null): string {
  if (!supabaseUrl || !SUPABASE_STORAGE.test(supabaseUrl)) return supabaseUrl;
  const path = `/cdn/img?u=${encodeURIComponent(supabaseUrl)}`;
  if (publicHost) return `https://${publicHost}${path}`;
  return path;
}

export function optimizeLandingImageUrl(
  src: string,
  _opts: { width: number; height?: number; quality?: number; format?: "webp" | "origin"; resize?: string },
  publicHost?: string | null,
): string {
  if (!src) return src;
  return wrapLandingCdnUrl(src, publicHost);
}

export function landingHeroPreloadHref(src: string, publicHost?: string | null): string {
  if (!src) return src;
  if (SUPABASE_PUBLIC_OBJECT.test(src)) {
    return optimizeLandingImageUrl(src, { width: 800, format: "webp" }, publicHost);
  }
  return wrapLandingCdnUrl(src, publicHost);
}

/** No resized variants exist, so there is no srcset to offer. */
export function landingHeroSrcSet(_src: string, _publicHost?: string | null): string {
  return "";
}

export const LANDING_HERO_SIZES =
  "(max-width: 640px) 90vw, (max-width: 1024px) 50vw, 480px";
