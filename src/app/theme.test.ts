// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('./globals.css', import.meta.url)), 'utf8');

const BASE = '#1a1008';
const TEXT_TOKENS = [
  'parchment',
  'bone',
  'ash',
  'dust',
  'candle',
  'flame',
  'ember',
  'verdigris',
  'blood',
  'wisp',
] as const;
const BG_TOKENS = ['night', 'crypt', 'abyss'] as const;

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

describe('candlelit theme (Req 6.1)', () => {
  it('anchors the base background on #1a1008', () => {
    expect(token('night')).toBe(BASE);
  });

  it('uses no background lighter than #1a1008', () => {
    for (const bg of BG_TOKENS) {
      expect(luminance(token(bg))).toBeLessThanOrEqual(luminance(BASE));
    }
  });

  it.each(TEXT_TOKENS)('text colour %s meets 4.5:1 against every background', (name) => {
    for (const bg of BG_TOKENS) {
      expect(contrast(token(name), token(bg))).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('animations (Req 6.2, 6.3, 6.6)', () => {
  it('defines bubbling animation tokens', () => {
    expect(css).toMatch(/--animate-bubble:\s*bubble\b[^;]*infinite/);
    keyframes('bubble');
  });

  it('flicker keyframes have at least three opacity and shadow steps', () => {
    const body = keyframes('flicker');
    expect(css).toMatch(/--animate-flicker:\s*flicker\b[^;]*infinite/);
    expect(new Set(body.match(/opacity:\s*[\d.]+/g)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(body.match(/box-shadow:\s*[^;]+/g)).size).toBeGreaterThanOrEqual(3);
  });

  it('disables all keyframe animations under prefers-reduced-motion with a static glow', () => {
    const idx = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(idx).toBeGreaterThan(-1);
    const block = css.slice(idx);
    expect(block).toMatch(/animation:\s*none\s*!important/);
    expect(block).toMatch(/transition-duration:\s*0s\s*!important/);
    expect(block).toMatch(/\.animate-flicker\s*{[^}]*box-shadow:\s*var\(--shadow-glow\)/);
  });
});

describe('fonts (Req 6.4)', () => {
  it('maps display to Cinzel and sans to Inter via next/font variables', () => {
    expect(css).toMatch(/--font-display:\s*var\(--font-cinzel\)/);
    expect(css).toMatch(/--font-sans:\s*var\(--font-inter\)/);
  });
});
