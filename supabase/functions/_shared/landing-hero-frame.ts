/** Main image size and frame ratio for landing-ssr. Ratio mirrors src/lib/landingHeroFrame.ts. */
export type HeroSize = [width: number, height: number];

const MIN_RATIO = 0.75;
const MAX_RATIO = 1.8;
const HEADER_BYTES = 64;
const TIMEOUT_MS = 800;
const sizes = new Map<string, HeroSize>();

export function heroFrameRatio(size?: HeroSize | null): number {
  const [width, height] = size ?? [];
  if (!width || !height) return 1;
  return Math.round(Math.min(MAX_RATIO, Math.max(MIN_RATIO, width / height)) * 1000) / 1000;
}

/** Reads WebP/PNG dimensions from the file header; null for any other format. */
export function parseImageSize(b: Uint8Array): HeroSize | null {
  if (b.length < 30) return null;
  const tag = (at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);
  const u24 = (at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);
  let size: HeroSize | null = null;
  if (tag(0) === "RIFF" && tag(8) === "WEBP") {
    const kind = tag(12);
    if (kind === "VP8X") size = [u24(24) + 1, u24(27) + 1];
    else if (kind === "VP8 ") size = [(b[26] | (b[27] << 8)) & 0x3fff, (b[28] | (b[29] << 8)) & 0x3fff];
    else if (kind === "VP8L") {
      size = [((b[21] | (b[22] << 8)) & 0x3fff) + 1, (((b[22] >> 6) | (b[23] << 2) | (b[24] << 10)) & 0x3fff) + 1];
    }
  } else if (b[0] === 0x89 && tag(1).startsWith("PNG")) {
    const u32 = (at: number) => ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0;
    size = [u32(16), u32(20)];
  }
  return size && size[0] > 0 && size[1] > 0 ? size : null;
}

/** Best effort: the page renders with a square frame when the size is unknown. */
export async function getImageSize(src: string, storageOrigin: string): Promise<HeroSize | null> {
  if (!src || !src.startsWith(`${storageOrigin}/storage/v1/object/public/`)) return null;
  const known = sizes.get(src);
  if (known) return known;
  try {
    const res = await fetch(src, {
      headers: { Range: `bytes=0-${HEADER_BYTES - 1}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok || !res.body) return null;
    const reader = res.body.getReader();
    let head = new Uint8Array(0);
    while (head.length < 30) {
      const { value, done } = await reader.read();
      if (done) break;
      const next = new Uint8Array(head.length + value.length);
      next.set(head);
      next.set(value, head.length);
      head = next;
    }
    await reader.cancel().catch(() => {});
    const size = parseImageSize(head);
    if (size) {
      if (sizes.size > 500) sizes.clear();
      sizes.set(src, size);
    }
    return size;
  } catch {
    return null;
  }
}
