// @vitest-environment node
// Contrast audit for the colour pairings actually used by components (Req 6.1, 6.7).
// Tokens are parsed from src/app/globals.css; ratios use src/lib/contrast.ts.
// Translucent layers (bg-night/80, bg-glass, bg-blood/15 …) are alpha-composited
// onto what sits beneath them, and vial text is also checked at the flicker
// keyframes' lowest opacity, because the whole vial fades with it.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '@/lib/contrast';
import pricesData from '@/data/prices.json';

const SRC = fileURLToPath(new URL('.', import.meta.url));
const css = readFileSync(join(SRC, 'app/globals.css'), 'utf8');

function token(name: string): string {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`missing --color-${name}`);
  return m[1].toLowerCase();
}

type RGB = [number, number, number];
const rgb = (hex: string): RGB =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const toHex = (c: RGB) =>
  '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
/** `top` at opacity `alpha` composited over `under`. */
function over(top: string, alpha: number, under: string): string {
  const [a, b] = [rgb(top), rgb(under)];
  return toHex(a.map((v, i) => v * alpha + b[i] * (1 - alpha)) as RGB);
}

const night = token('night');
const crypt = token('crypt');
const abyss = token('abyss');
const parchment = token('parchment');
// --color-glass is rgb(243 230 200 / 0.08): parchment at 8%.
const glassAlpha = Number(/--color-glass:\s*rgb\([^/]+\/\s*([\d.]+)\)/.exec(css)?.[1]);
const glassOverNight = over(parchment, glassAlpha, night);
/** Body of `@keyframes <name> { … }`, found by brace matching. */
function keyframes(name: string): string {
  const start = css.indexOf(`@keyframes ${name}`);
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
  }
  throw new Error(`missing @keyframes ${name}`);
}
const minFlickerOpacity = Math.min(
  ...[...keyframes('flicker').matchAll(/opacity:\s*([\d.]+)/g)].map((m) => Number(m[1])),
);

/** Text colours allowed in components; each must pass on every themed surface. */
const TEXT_TOKENS = [
  'parchment', 'bone', 'ash', 'dust', 'candle', 'flame', 'ember', 'verdigris', 'blood', 'wisp',
] as const;

interface Pair {
  where: string;
  fg: string;
  bg: string;
  min: number;
}
const t = (n: string) => token(n);

/** Pairings used on opaque or tinted surfaces (component → text on background). */
const PAIRS: Pair[] = [
  // Trade form: selected side chip and submit button sit on bg-soot.
  { where: 'TradeForm selected side', fg: t('candle'), bg: t('soot'), min: 4.5 },
  { where: 'TradeForm submit hover', fg: t('flame'), bg: t('soot'), min: 4.5 },
  { where: 'TradeForm disabled submit', fg: t('dust'), bg: crypt, min: 4.5 },
  { where: 'TradeForm placeholder', fg: t('dust'), bg: abyss, min: 4.5 },
  // Reset dialog.
  { where: 'Reset trigger hover', fg: t('blood'), bg: over(t('blood'), 0.1, night), min: 4.5 },
  { where: 'Reset confirm', fg: t('blood'), bg: over(t('blood'), 0.15, crypt), min: 4.5 },
  { where: 'Reset confirm hover', fg: t('blood'), bg: over(t('blood'), 0.25, crypt), min: 4.5 },
  { where: 'Reset cancel hover', fg: parchment, bg: over(parchment, glassAlpha, crypt), min: 4.5 },
  // Price chart SVG text (drawer bg-night).
  { where: 'PriceChart tick labels', fg: t('bone'), bg: night, min: 4.5 },
  // Non-text: 2px focus ring vs every surface it can sit on (WCAG 1.4.11).
  ...[night, crypt, abyss, t('soot'), glassOverNight].map((bg) => ({
    where: `focus outline on ${bg}`,
    fg: t('candle'),
    bg,
    min: 3,
  })),
  { where: 'PriceChart axis frame', fg: t('dust'), bg: night, min: 3 },
];

/** Vial text over each tradable element's liquid, at full and minimum flicker opacity. */
function vialPairs(): Pair[] {
  const out: Pair[] = [];
  for (const { symbol, vialColor } of pricesData as { symbol: string; vialColor: string }[]) {
    // Liquid: vialColor at 70% over the glass cell.
    const liquid = over(vialColor, 0.7, glassOverNight);
    // Text may overlap glass or liquid depending on cell size; check both.
    for (const under of [glassOverNight, liquid]) {
      const layers = [
        { label: 'atomic number', fg: t('bone'), chip: 0.8 },
        { label: 'symbol', fg: parchment, chip: 0.7 },
        { label: 'live price', fg: t('candle'), chip: 0.8 },
      ];
      for (const { label, fg, chip } of layers) {
        const bg = over(night, chip, under);
        for (const opacity of [1, minFlickerOpacity]) {
          out.push({
            where: `Vial ${symbol} ${label} @${opacity}`,
            fg: over(fg, opacity, night),
            bg: over(bg, opacity, night),
            min: 4.5,
          });
        }
      }
    }
  }
  return out;
}

/** All .tsx sources under components/ and app/, excluding tests. */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sources(p);
    return p.endsWith('.tsx') && !p.includes('.test.') ? [p] : [];
  });
}

describe('contrast of used colour pairings (Req 6.1, 6.7)', () => {
  it('reads a sensible flicker minimum and glass alpha from globals.css', () => {
    expect(minFlickerOpacity).toBeGreaterThan(0.5);
    expect(minFlickerOpacity).toBeLessThan(1);
    expect(glassAlpha).toBeGreaterThan(0);
  });

  it.each(TEXT_TOKENS.flatMap((fg) => ['night', 'crypt', 'abyss'].map((bg) => [fg, bg])))(
    'text-%s on bg-%s ≥ 4.5:1',
    (fg, bg) => {
      expect(contrastRatio(t(fg), t(bg))).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each([...PAIRS, ...vialPairs()].map((p) => [p.where, p] as const))('%s', (_, p) => {
    const ratio = contrastRatio(p.fg, p.bg);
    expect(ratio, `${p.fg} on ${p.bg} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(p.min);
  });

  it('components only colour text with AA-checked theme tokens', () => {
    const allowed = new Set<string>(TEXT_TOKENS);
    const offenders: string[] = [];
    for (const file of sources(SRC)) {
      const code = readFileSync(file, 'utf8');
      for (const m of code.matchAll(/(?:^|[\s"'`:])(?:text|fill)-([a-z]+(?:-\d+)?|\[#[^\]]+\])(?:\/\d+)?(?=[\s"'`])/g)) {
        const name = m[1];
        // Skip size/alignment utilities (text-sm, text-right, text-[0.5rem] …).
        if (/^(xs|sm|base|lg|[2-9]?xl|left|right|center|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip|none)$/.test(name)) continue;
        if (!allowed.has(name)) offenders.push(`${file.slice(SRC.length)}: ${m[0].trim()}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('no component paints a surface with an off-palette colour', () => {
    const offenders: string[] = [];
    for (const file of sources(SRC)) {
      const code = readFileSync(file, 'utf8');
      for (const m of code.matchAll(/\bbg-(?:\[#[0-9a-fA-F]+\]|(?:amber|red|gray|zinc|neutral|stone|slate|white|black)\b[^\s"'`]*)/g)) {
        offenders.push(`${file.slice(SRC.length)}: ${m[0]}`);
      }
    }
    // The cork stopper is a tiny decorative swatch with no text on it.
    expect(offenders.filter((o) => !o.includes('Vial.tsx: bg-[#8a5a2b]'))).toEqual([]);
  });
});
