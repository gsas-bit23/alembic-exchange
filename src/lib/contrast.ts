// WCAG relative-luminance contrast helpers (WCAG 2.x definition).

/** Base page background (#060a1a, the `ink` theme token). */
export const BASE_BG = '#060a1a';

/** Every opaque background token, darkest to lightest (ink, surface, elevated, raised). */
export const BACKGROUNDS = ['#060a1a', '#0c0d26', '#130f33', '#1c1442'] as const;

function parseHex(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Contrast ratio (1–21) between two hex colours; NaN if either is not valid hex. */
export function contrastRatio(a: string, b: string): number {
  const pa = parseHex(a);
  const pb = parseHex(b);
  if (!pa || !pb) return NaN;
  const la = luminance(pa);
  const lb = luminance(pb);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Returns `color` if it reaches `minRatio` against `bg`, otherwise `fallback`.
 * Used so dark vial colours don't produce an invisible chart line.
 */
export function readableColor(
  color: string,
  fallback: string,
  bg: string = BASE_BG,
  minRatio = 3,
): string {
  const ratio = contrastRatio(color, bg);
  return Number.isFinite(ratio) && ratio >= minRatio ? color : fallback;
}
