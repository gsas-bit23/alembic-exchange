// @vitest-environment node
// Spectral Apothecary design system checks (Req 6.1–6.4, 6.6; redesign R1, R3.7).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('./globals.css', import.meta.url)), 'utf8');
/** globals.css without comments, for checks on declarations only. */
const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
const layout = readFileSync(fileURLToPath(new URL('./layout.tsx', import.meta.url)), 'utf8');

const BASE = '#060a1a';
const TEXT_TOKENS = [
  'fg',
  'muted',
  'faint',
  'accent',
  'accent-bright',
  'spirit',
  'gain',
  'loss',
] as const;
const BG_TOKENS = ['ink', 'surface', 'elevated', 'raised'] as const;

function token(name: string): string {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`missing --color-${name}`);
  return m[1].toLowerCase();
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** HSL hue (0–360) and saturation (0–1) of a hex colour. */
function hueSat(hex: string): { hue: number; sat: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return { hue: 0, sat: 0 };
  const l = (max + min) / 2;
  const sat = d / (1 - Math.abs(2 * l - 1));
  let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue *= 60;
  return { hue: hue < 0 ? hue + 360 : hue, sat };
}

/** Extract the body of `@keyframes <name> { ... }` with brace matching. */
function keyframes(name: string): string {
  const start = css.indexOf(`@keyframes ${name}`);
  if (start < 0) throw new Error(`missing @keyframes ${name}`);
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
  }
  throw new Error('unbalanced braces');
}

describe('spectral palette (Req 6.1, R1)', () => {
  it('anchors the base background on midnight navy #060a1a', () => {
    expect(token('ink')).toBe(BASE);
  });

  it('keeps every background dark, stepping from navy toward violet', () => {
    for (const bg of BG_TOKENS) {
      expect(luminance(token(bg))).toBeLessThan(0.03);
    }
    // The lightest surface leans violet (blue > red > green), not brown.
    const raised = token('raised');
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(raised.slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r);
    expect(r).toBeGreaterThan(g);
  });

  it.each(TEXT_TOKENS)('text colour %s meets 4.5:1 against every background', (name) => {
    for (const bg of BG_TOKENS) {
      expect(contrast(token(name), token(bg))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('text on the primary button (on-accent on accent) meets 4.5:1', () => {
    expect(contrast(token('on-accent'), token('accent'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('on-accent'), token('accent-bright'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('on-accent'), token('spirit'))).toBeGreaterThanOrEqual(4.5);
  });

  it('uses the spectral accents: ghostly cyan, potion violet and toxic green', () => {
    expect(token('accent')).toBe('#22d3ee');
    expect(token('spirit')).toBe('#c084fc');
    expect(token('gain')).toBe('#34d399');
  });

  it('drops the brown/yellow palette entirely (no saturated hue in 20°–65°)', () => {
    const offenders = [...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)]
      .map(([, name, hex]) => ({ name, ...hueSat(hex.toLowerCase()) }))
      .filter(({ hue, sat }) => sat > 0.15 && hue >= 20 && hue <= 65)
      .map(({ name }) => name);
    expect(offenders).toEqual([]);
  });
});

describe('animations (Req 6.2, 6.3, 6.6, R1.5)', () => {
  it('defines bubbling animation tokens', () => {
    expect(css).toMatch(/--animate-bubble:\s*bubble\b[^;]*infinite/);
    keyframes('bubble');
  });

  it('flicker keyframes have at least three distinct glow steps on the vial glow layer', () => {
    const body = keyframes('flicker');
    expect(css).toMatch(/--animate-flicker:\s*flicker\b[^;]*infinite/);
    expect(new Set(body.match(/opacity:\s*[\d.]+/g)).size).toBeGreaterThanOrEqual(3);
    // The glow itself is a static shadow on ::after; only its opacity flickers.
    expect(css).toMatch(/@utility vial-glow\s*{[\s\S]*?&::after\s*{[^}]*box-shadow:\s*var\(--shadow-glow-bright\)[^}]*animation:\s*var\(--animate-flicker\)/);
  });

  it.each(['fog', 'drift', 'rise', 'rune', 'float'])('defines the %s haunted-lab animation', (name) => {
    expect(css).toMatch(new RegExp(`--animate-${name}:\\s*${name}\\b`));
    keyframes(name);
  });

  it('disables all keyframe animations under prefers-reduced-motion with a static glow', () => {
    const idx = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(idx).toBeGreaterThan(-1);
    const block = css.slice(idx);
    expect(block).toMatch(/animation:\s*none\s*!important/);
    expect(block).toMatch(/transition-duration:\s*0s\s*!important/);
    expect(block).toMatch(/\.vial-glow::after\s*{[^}]*opacity:\s*0\.7\s*!important/);
  });
});

/** Bodies of every @keyframes rule, by name. */
function allKeyframes(): Map<string, string> {
  const names = [...css.matchAll(/@keyframes ([a-z-]+)/g)].map((m) => m[1]);
  return new Map(names.map((n) => [n, keyframes(n)]));
}

describe('performance (R6)', () => {
  it('ambient keyframes animate only transform and opacity (compositor-only)', () => {
    // sheen pans gradient text (background-position) and is paused off screen.
    const allowed = /^(transform|opacity|background-position)$/;
    const offenders: string[] = [];
    for (const [name, body] of allKeyframes()) {
      for (const [, prop] of body.matchAll(/([a-z-]+)\s*:/g)) {
        if (!allowed.test(prop)) offenders.push(`${name}: ${prop}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('decorative layers use pre-softened gradients, not filter: blur()', () => {
    expect(rules).not.toMatch(/(?<!backdrop-)filter:\s*blur\(/);
    const blurs = [...css.matchAll(/backdrop-filter:\s*blur\((\d+)px\)/g)].map((m) => Number(m[1]));
    expect(Math.max(...blurs)).toBeLessThanOrEqual(8);
  });

  it('does not use background-attachment: fixed (repaints on scroll)', () => {
    expect(rules).not.toMatch(/background-attachment:\s*fixed/);
  });

  it('pauses off-screen scenes and the page behind modals', () => {
    expect(css).toMatch(/\[data-offscreen\] \*[\s\S]*?animation-play-state:\s*paused/);
    expect(css).toMatch(/html\[data-modal-open\][\s\S]*?animation-play-state:\s*paused/);
    // The header's animated logo sits outside <main>; it must pause too.
    expect(css).toMatch(/html\[data-modal-open\] header \*/);
  });

  it('drops extra particles on small screens and low-power devices', () => {
    expect(css).toMatch(/@media \(width < 40rem\)\s*{\s*\[data-particle="extra"\]\s*{\s*display:\s*none/);
    expect(css).toMatch(/html\[data-lowpower\] \[data-particle="extra"\]/);
  });
});

describe('fonts (Req 6.4, R1.4)', () => {
  it('maps display to Inter Tight, sans to Inter and mono to Geist Mono', () => {
    expect(css).toMatch(/--font-display:\s*"Inter Tight"/);
    expect(css).toMatch(/--font-sans:\s*"Inter"/);
    expect(css).toMatch(/--font-mono:\s*"Geist Mono"/);
  });

  it('self-hosts every face via @fontsource (no runtime font requests)', () => {
    for (const pkg of ['@fontsource/inter/', '@fontsource/inter-tight/', '@fontsource/geist-mono/']) {
      expect(layout).toContain(pkg);
    }
    expect(layout).not.toMatch(/next\/font\/google|fonts\.googleapis/);
  });
});
