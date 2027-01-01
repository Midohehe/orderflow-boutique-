/**
 * Landing image URLs, edge-cached through `/cdn/img`.
 * Supabase image transformation (render/image) is not enabled on this project and
 * answers 403, so originals are served. Uploads are already compressed.
 */

const SUPABASE_PUBLIC_OBJECT =
  /^(https:\/\/[^/]+)\/storage\/v1\/object\/public\/(.+)$/i;

const SUPABASE_STORAGE =
  /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\//i;

export type LandingImageOptions = {
  width: number;
  height?: number;
  quality?: number;
  format?: "webp" | "origin";
  resize?: "cover" | "contain" | "fill";
};

export function isOptimizableLandingImage(src: string): boolean {
  return SUPABASE_PUBLIC_OBJECT.test(src || "");
}

function isSupabaseStorageUrl(src: string): boolean {
  return SUPABASE_STORAGE.test(src || "");
}

/** Route Supabase storage URLs through Cloudflare Worker `/cdn/img` (edge-cached). */
export function wrapLandingCdnUrl(supabaseUrl: string, publicHost?: string | null): string {
  if (!supabaseUrl || !isSupabaseStorageUrl(supabaseUrl)) return supabaseUrl;
  if (typeof window !== "undefined" && import.meta.env?.DEV) return supabaseUrl;

  const path = `/cdn/img?u=${encodeURIComponent(supabaseUrl)}`;
  if (publicHost) return `https://${publicHost}${path}`;
  return path;
}

export function optimizeLandingImageUrl(
  src: string,
  _opts: LandingImageOptions,
  publicHost?: string | null
): string {
  if (!src) return src;
  return wrapLandingCdnUrl(src, publicHost);
}

/** Hero LCP defaults — matches common breakpoints. */
export const LANDING_HERO_WIDTHS = [480, 640, 800, 960] as const;
export const LANDING_THUMB_WIDTHS = [80, 160] as const;

export function landingHeroPreloadHref(src: string, publicHost?: string | null): string {
  if (!src) return src;
  if (isOptimizableLandingImage(src)) {
    return optimizeLandingImageUrl(src, { width: 800, format: "webp" }, publicHost);
  }
  return wrapLandingCdnUrl(src, publicHost);
}
