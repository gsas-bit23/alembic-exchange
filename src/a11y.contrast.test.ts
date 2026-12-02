// @vitest-environment node
// Contrast audit for the colour pairings actually used by components (Req 6.1, 6.7, R1.3).
// Tokens are parsed from src/app/globals.css; ratios use src/lib/contrast.ts.
// Translucent layers (bg-ink/80, bg-glass, bg-loss/15, card-glass …) are
// alpha-composited onto what sits beneath them. The vial flicker animates the
// glow (box-shadow) only, so vial text is checked at full opacity.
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

const t = (n: string) => token(n);
const ink = t('ink');
const surface = t('surface');
const elevated = t('elevated');
const raised = t('raised');
const fg = t('fg');

// --color-glass is rgb(241 236 255 / 0.05): moonlight at 5%.
const glassAlpha = Number(/--color-glass:\s*rgb\([^/]+\/\s*([\d.]+)\)/.exec(css)?.[1]);
const glassOverInk = over(fg, glassAlpha, ink);
const glassOverSurface = over(fg, glassAlpha, surface);
// card-glass: rgb(12 13 38 / 0.74) (surface at 74%) over the page.
const cardAlpha = Number(/@utility card-glass\s*{[^}]*background-color:\s*rgb\([^/]+\/\s*([\d.]+)\)/.exec(css)?.[1]);
const cardOverInk = over(surface, cardAlpha, ink);

/** Text colours allowed in components; each must pass on every themed surface. */
const TEXT_TOKENS = [
  'fg', 'muted', 'faint', 'accent', 'accent-bright', 'spirit', 'gain', 'loss', 'on-accent',
] as const;
/** Text tokens that sit on dark surfaces (on-accent sits on bright fills, checked below). */
const ON_DARK = TEXT_TOKENS.filter((n) => n !== 'on-accent');
const BACKGROUNDS = ['ink', 'surface', 'elevated', 'raised'] as const;

interface Pair {
  where: string;
  fg: string;
  bg: string;
  min: number;
}

/** Pairings used on opaque or tinted surfaces (component → text on background). */
const PAIRS: Pair[] = [
  // Primary buttons and badges: dark ink text on bright fills.
  { where: 'Primary button', fg: t('on-accent'), bg: t('accent'), min: 4.5 },
  { where: 'Primary button hover', fg: t('on-accent'), bg: t('accent-bright'), min: 4.5 },
  { where: 'How-it-works step badge', fg: t('on-accent'), bg: t('spirit'), min: 4.5 },
  // Trade form.
  { where: 'TradeForm buy chip', fg: t('gain'), bg: raised, min: 4.5 },
  { where: 'TradeForm sell chip', fg: t('loss'), bg: raised, min: 4.5 },
  { where: 'TradeForm disabled submit', fg: t('faint'), bg: raised, min: 4.5 },
  { where: 'TradeForm placeholder', fg: t('faint'), bg: ink, min: 4.5 },
  // Sound toggle (on): accent text on a 10% accent tint over the header glass.
  { where: 'Sound toggle on', fg: t('accent'), bg: over(t('accent'), 0.1, surface), min: 4.5 },
  // Reset dialog.
  { where: 'Reset trigger hover', fg: t('loss'), bg: over(t('loss'), 0.1, ink), min: 4.5 },
  { where: 'Reset confirm', fg: t('loss'), bg: over(t('loss'), 0.15, elevated), min: 4.5 },
  { where: 'Reset confirm hover', fg: t('loss'), bg: over(t('loss'), 0.25, elevated), min: 4.5 },
  { where: 'Reset cancel hover', fg, bg: over(fg, glassAlpha, elevated), min: 4.5 },
  // Rows highlighted on hover (bg-raised/40 over the card).
  ...ON_DARK.map((n) => ({ where: `table row hover ${n}`, fg: t(n), bg: over(raised, 0.4, cardOverInk), min: 4.5 })),
  // Glass cards over the page.
  ...ON_DARK.map((n) => ({ where: `card-glass ${n}`, fg: t(n), bg: cardOverInk, min: 4.5 })),
  // Gradient text: both stops must pass on every background.
  ...BACKGROUNDS.flatMap((bg) =>
    ['accent', 'accent-bright', 'spirit'].map((stop) => ({
      where: `text-gradient stop ${stop} on ${bg}`,
      fg: t(stop),
      bg: t(bg),
      min: 4.5,
    })),
  ),
  // Price chart SVG text on its bg-ink/60 frame inside the drawer.
  { where: 'PriceChart tick labels', fg: t('muted'), bg: over(ink, 0.6, surface), min: 4.5 },
  // Non-text: 2px focus ring vs every surface it can sit on (WCAG 1.4.11).
  ...[ink, surface, elevated, raised, glassOverInk, cardOverInk].map((bg) => ({
    where: `focus outline on ${bg}`,
    fg: t('accent'),
    bg,
    min: 3,
  })),
  { where: 'PriceChart axis frame', fg: t('faint'), bg: over(ink, 0.6, surface), min: 3 },
];

/** Text on chips over each tradable element's potion: exchange shelf, preview and hero vials. */
function vialPairs(): Pair[] {
  const out: Pair[] = [];
  for (const { symbol, vialColor } of pricesData as { symbol: string; vialColor: string }[]) {
    const color = vialColor.toLowerCase();
    // Shelf / preview: liquid at 70% over the glass cell; hero: 80%.
    const shelfLiquid = over(color, 0.7, glassOverSurface);
    const heroLiquid = over(color, 0.8, glassOverInk);
    // The liquid carries a white highlight at the top (up to 28%); check the brightest band too.
    const highlight = over('#ffffff', 0.28, heroLiquid);
    const layers = [
      { label: 'atomic number', fg: t('muted'), chip: 0.8, under: [glassOverSurface, shelfLiquid] },
      { label: 'symbol', fg, chip: 0.7, under: [glassOverSurface, shelfLiquid] },
      { label: 'live price', fg: t('accent'), chip: 0.8, under: [glassOverSurface, shelfLiquid] },
      { label: 'hero symbol', fg, chip: 0.75, under: [heroLiquid, highlight] },
    ];
    for (const { label, fg: text, chip, under } of layers) {
      for (const u of under) {
        out.push({ where: `Vial ${symbol} ${label}`, fg: text, bg: over(ink, chip, u), min: 4.5 });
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
  it('reads glass and card alphas from globals.css', () => {
    expect(glassAlpha).toBeGreaterThan(0);
    expect(glassAlpha).toBeLessThan(0.2);
    expect(cardAlpha).toBeGreaterThan(0.5);
  });

  it.each(ON_DARK.flatMap((f) => BACKGROUNDS.map((bg) => [f, bg])))(
    'text-%s on bg-%s ≥ 4.5:1',
    (f, bg) => {
      expect(contrastRatio(t(f), t(bg))).toBeGreaterThanOrEqual(4.5);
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
      for (const m of code.matchAll(/(?:^|[\s"'`:])(?:text|fill)-([a-z]+(?:-[a-z0-9]+)*|\[#[^\]]+\])(?:\/\d+)?(?=[\s"'`])/g)) {
        const name = m[1];
        // Skip size/alignment utilities (text-sm, text-right, text-[0.5rem] …) and gradient text.
        if (/^(xs|sm|base|lg|[2-9]?xl|left|right|center|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip|none|gradient)$/.test(name)) continue;
        if (!allowed.has(name)) offenders.push(`${file.slice(SRC.length)}: ${m[0].trim()}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('no component paints a surface with an off-palette colour', () => {
    const offenders: string[] = [];
    for (const file of sources(SRC)) {
      const code = readFileSync(file, 'utf8');
      for (const m of code.matchAll(/\bbg-(?:\[#[0-9a-fA-F]+\]|(?:amber|yellow|orange|brown|red|gray|zinc|neutral|stone|slate|white|black)\b[^\s"'`]*)/g)) {
        offenders.push(`${file.slice(SRC.length)}: ${m[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
