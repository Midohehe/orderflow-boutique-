/**
 * Frame ratio for the main product image. The frame follows the picture so wide
 * shots get no empty bands; very tall or very wide ones are bounded to keep the
 * price and order form close. Mirrored in supabase/functions/_shared/landing-hero-frame.ts.
 */
export type HeroSize = [width: number, height: number];

const MIN_RATIO = 0.75;
const MAX_RATIO = 1.8;

export function heroFrameRatio(size?: HeroSize | null): number {
  const [width, height] = size ?? [];
  if (!width || !height) return 1;
  return Math.round(Math.min(MAX_RATIO, Math.max(MIN_RATIO, width / height)) * 1000) / 1000;
}
