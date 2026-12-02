// Rune Sigil logo geometry: the single source of truth for the React
// <RuneSigil> component and for the generated brand files (src/app/icon.svg,
// icon PNG, apple-icon, Open Graph image; see scripts/generate-brand-assets.mjs).
//
// Design: the alchemical sign for gold/sun (circle with a centre dot and
// radiating rays) inside a thin double ring carrying small rune marks,
// recoloured to the site palette: ghostly cyan #22D3EE → potion violet #C084FC.
//
// Three levels of detail, drawn on a 100×100 viewBox:
//   detailed (≥ 64px):   double ring, 12 runes, 16 alternating rays.
//   compact  (32–63px):  same structure with heavier strokes, 6 larger runes
//                        and 8 rays, so the rune ring still reads (header).
//   simple   (< 32px):   one heavy ring, 8 bold rays (4 long, 4 short), bold
//                        circle and dot, so the mark stays crisp at 16px.
// Strokes are whole/half units so they land on pixel edges at common sizes.
// No imports: Node runs this file directly (type stripping) in the generator.

export const SIGIL_COLORS = {
  cyan: '#22d3ee',
  cyanBright: '#67e8f9',
  violet: '#c084fc',
} as const;

/** Rendered sizes (px) below which the lighter variants are used. */
export const SIMPLE_BELOW_PX = 32;
export const COMPACT_BELOW_PX = 64;

export type SigilVariant = 'detailed' | 'compact' | 'simple';

export function variantForSize(size: number): SigilVariant {
  if (size < SIMPLE_BELOW_PX) return 'simple';
  return size < COMPACT_BELOW_PX ? 'compact' : 'detailed';
}

export interface SigilCircle {
  r: number;
  strokeWidth: number;
}

export interface SigilGeometry {
  /** Rings around the sigil (outer first). */
  rings: SigilCircle[];
  /** Small rune glyphs: path data already placed on the ring. */
  runes: string[];
  runeStrokeWidth: number;
  /** Radiating rays as path data. */
  rays: string;
  rayStrokeWidth: number;
  /** The circle of the gold sign. */
  core: SigilCircle;
  /** Radius of the filled centre dot. */
  dot: number;
}

const C = 50;
const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Rune glyphs (Elder Futhark-like) in a local box of about ±3 units,
 * upright with the glyph's top pointing away from the centre.
 */
export const RUNE_GLYPHS = {
  gebo: 'M-2.4 -3 L2.4 3 M2.4 -3 L-2.4 3',
  fehu: 'M-1.4 3 V-3 M-1.4 -3 L2 -1.2 M-1.4 -0.4 L2 1.4',
  raidho: 'M-1.4 3 V-3 L1.6 -1.5 L-1.4 0 L1.6 3',
  wunjo: 'M-1.4 3 V-3 L1.6 -1.2 L-1.4 0.8',
  kaunan: 'M1.6 -3 L-1.4 0 L1.6 3',
  tiwaz: 'M0 3 V-3 M-2 -1 L0 -3 L2 -1',
  algiz: 'M0 3 V-3 M-2.2 -3 L0 -0.6 L2.2 -3',
} as const;

export type RuneName = keyof typeof RUNE_GLYPHS;

/** Clockwise from 12 o'clock, echoing the reference ring. */
export const RUNE_SEQUENCE: readonly RuneName[] = [
  'raidho', 'wunjo', 'gebo', 'kaunan', 'gebo', 'algiz',
  'raidho', 'kaunan', 'gebo', 'tiwaz', 'gebo', 'fehu',
];

/** Places a glyph path at `angleDeg` (0 = top, clockwise) on radius `r`, scaled by `scale`. */
export function placeGlyph(d: string, angleDeg: number, r: number, scale = 1): string {
  const a = (angleDeg * Math.PI) / 180;
  const cx = C + r * Math.sin(a);
  const cy = C - r * Math.cos(a);
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  // Transform every "x y" pair: scale, rotate by the angle, translate.
  // `d` must use only M/L with absolute pairs (see expandVertical).
  return d.replace(/(-?\d*\.?\d+)\s+(-?\d*\.?\d+)/g, (_, xs: string, ys: string) => {
    const x = Number(xs) * scale;
    const y = Number(ys) * scale;
    return `${round(cx + x * cos - y * sin)} ${round(cy + x * sin + y * cos)}`;
  });
}

/** Expands relative-free `V` commands into explicit `L x y` using the previous point. */
export function expandVertical(d: string): string {
  const out: string[] = [];
  let x = 0;
  for (const token of d.match(/[MLV][^MLVZ]*/g) ?? []) {
    const cmd = token[0];
    const nums = token.slice(1).trim().split(/\s+/).map(Number);
    if (cmd === 'V') {
      out.push(`L${x} ${nums[0]}`);
    } else {
      x = nums[0];
      out.push(`${cmd}${nums[0]} ${nums[1]}`);
    }
  }
  return out.join(' ');
}

function rays(count: number, inner: number, long: number, short: number): string {
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = ((i * 360) / count) * (Math.PI / 180);
    const outer = i % 2 === 0 ? long : short;
    const sx = round(C + inner * Math.sin(a));
    const sy = round(C - inner * Math.cos(a));
    const ex = round(C + outer * Math.sin(a));
    const ey = round(C - outer * Math.cos(a));
    parts.push(`M${sx} ${sy} L${ex} ${ey}`);
  }
  return parts.join(' ');
}

export function sigilGeometry(variant: SigilVariant): SigilGeometry {
  if (variant === 'simple') {
    return {
      rings: [{ r: 44, strokeWidth: 8 }],
      runes: [],
      runeStrokeWidth: 0,
      rays: rays(8, 20, 32, 27),
      rayStrokeWidth: 7,
      core: { r: 11, strokeWidth: 7 },
      dot: 4,
    };
  }
  const runeRadius = 40;
  if (variant === 'compact') {
    return {
      rings: [
        { r: 46, strokeWidth: 3.5 },
        { r: 32, strokeWidth: 3 },
      ],
      runes: RUNE_SEQUENCE.filter((_, i) => i % 2 === 0).map((name, i) =>
        placeGlyph(expandVertical(RUNE_GLYPHS[name]), 30 + i * 60, 39, 1.3),
      ),
      runeStrokeWidth: 2.8,
      rays: rays(8, 14, 25, 21),
      rayStrokeWidth: 3.2,
      core: { r: 8.5, strokeWidth: 3.6 },
      dot: 3.2,
    };
  }
  return {
    rings: [
      { r: 47, strokeWidth: 1.75 },
      { r: 33, strokeWidth: 1.5 },
    ],
    runes: RUNE_SEQUENCE.map((name, i) =>
      placeGlyph(expandVertical(RUNE_GLYPHS[name]), 15 + i * 30, runeRadius, 0.95),
    ),
    runeStrokeWidth: 1.4,
    rays: rays(16, 13, 25, 19.5),
    rayStrokeWidth: 1.4,
    core: { r: 8, strokeWidth: 2 },
    dot: 2.4,
  };
}

export interface SigilSvgOptions {
  variant: SigilVariant;
  /** Pixel size written to width/height. */
  size?: number;
  /** Solid backdrop (e.g. for apple-icon, which iOS cannot render transparent). */
  background?: string;
  /** Unique id prefix for gradient defs. */
  idPrefix?: string;
}

/**
 * Standalone SVG markup for the sigil (used for src/app/icon.svg and the
 * rasterised PNGs). Mirrors what <RuneSigil> renders.
 */
export function sigilSvg({ variant, size = 256, background, idPrefix = 'rs' }: SigilSvgOptions): string {
  const g = sigilGeometry(variant);
  const stroke = `url(#${idPrefix}-stroke)`;
  const lines: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">`,
    `<title>Alembic Exchange</title>`,
    `<defs>`,
    `<linearGradient id="${idPrefix}-stroke" x1="12" y1="10" x2="88" y2="90" gradientUnits="userSpaceOnUse">`,
    `<stop offset="0" stop-color="${SIGIL_COLORS.cyanBright}"/>`,
    `<stop offset="0.45" stop-color="${SIGIL_COLORS.cyan}"/>`,
    `<stop offset="1" stop-color="${SIGIL_COLORS.violet}"/>`,
    `</linearGradient>`,
    `<radialGradient id="${idPrefix}-glow" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">`,
    `<stop offset="0" stop-color="${SIGIL_COLORS.violet}" stop-opacity="0.45"/>`,
    `<stop offset="0.45" stop-color="${SIGIL_COLORS.cyan}" stop-opacity="0.16"/>`,
    `<stop offset="1" stop-color="${SIGIL_COLORS.cyan}" stop-opacity="0"/>`,
    `</radialGradient>`,
    `</defs>`,
  ];
  if (background) lines.push(`<rect width="100" height="100" rx="22" fill="${background}"/>`);
  lines.push(`<circle cx="50" cy="50" r="50" fill="url(#${idPrefix}-glow)"/>`);
  lines.push(`<g fill="none" stroke="${stroke}" stroke-linecap="round" stroke-linejoin="round">`);
  for (const ring of g.rings) {
    lines.push(`<circle cx="50" cy="50" r="${ring.r}" stroke-width="${ring.strokeWidth}"/>`);
  }
  if (g.runes.length > 0) {
    lines.push(`<path d="${g.runes.join(' ')}" stroke-width="${g.runeStrokeWidth}"/>`);
  }
  lines.push(`<path d="${g.rays}" stroke-width="${g.rayStrokeWidth}"/>`);
  lines.push(`<circle cx="50" cy="50" r="${g.core.r}" stroke-width="${g.core.strokeWidth}"/>`);
  lines.push(`</g>`);
  lines.push(`<circle cx="50" cy="50" r="${g.dot}" fill="${stroke}"/>`);
  lines.push(`</svg>`);
  return lines.join('\n') + '\n';
}
