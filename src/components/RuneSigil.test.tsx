// Rune Sigil logo: geometry levels of detail, palette, accessibility,
// compositor-only animation, usage in header/footer, and the generated
// favicon / apple-icon / Open Graph files.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RuneSigil } from './RuneSigil';
import { Header } from './Header';
import { Disclaimer } from './Disclaimer';
import { AccountProvider } from './providers/AccountProvider';
import {
  RUNE_GLYPHS,
  RUNE_SEQUENCE,
  SIGIL_COLORS,
  sigilGeometry,
  sigilSvg,
  variantForSize,
} from '@/lib/runeSigil';

const root = process.cwd();
const app = (f: string) => path.join(root, 'src/app', f);
afterEach(cleanup);

/** Width, height and colour type from a PNG's IHDR chunk. */
function pngInfo(file: string) {
  const b = readFileSync(file);
  expect(b.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), colorType: b[25] };
}

/** Every number in an SVG path / attribute string. */
const numbers = (s: string) => [...s.matchAll(/-?\d*\.?\d+/g)].map((m) => Number(m[0]));

describe('sigil geometry', () => {
  it('picks a level of detail from the rendered size (16px → 256px)', () => {
    expect([16, 24, 31].map(variantForSize)).toEqual(['simple', 'simple', 'simple']);
    expect([32, 48, 63].map(variantForSize)).toEqual(['compact', 'compact', 'compact']);
    expect([64, 128, 256].map(variantForSize)).toEqual(['detailed', 'detailed', 'detailed']);
  });

  it('keeps the gold sign (circle, centre dot, rays) in every variant', () => {
    for (const v of ['simple', 'compact', 'detailed'] as const) {
      const g = sigilGeometry(v);
      expect(g.core.r).toBeGreaterThan(g.dot);
      expect(g.rays.match(/M/g)!.length).toBeGreaterThanOrEqual(8);
      expect(g.rings.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('carries rune marks on the ring only where they can be seen', () => {
    expect(sigilGeometry('simple').runes).toHaveLength(0);
    expect(sigilGeometry('compact').runes).toHaveLength(6);
    expect(sigilGeometry('detailed').runes).toHaveLength(RUNE_SEQUENCE.length);
    for (const name of RUNE_SEQUENCE) expect(RUNE_GLYPHS[name]).toBeTruthy();
  });

  it('simplified variant has strokes of at least ~1px at 16px', () => {
    const g = sigilGeometry('simple');
    const px = 16 / 100;
    for (const w of [...g.rings.map((r) => r.strokeWidth), g.rayStrokeWidth, g.core.strokeWidth]) {
      expect(w * px).toBeGreaterThanOrEqual(1.1);
    }
  });

  it('stays inside the 100×100 viewBox, stroke included', () => {
    for (const v of ['simple', 'compact', 'detailed'] as const) {
      const g = sigilGeometry(v);
      for (const ring of g.rings) expect(ring.r + ring.strokeWidth / 2).toBeLessThanOrEqual(50);
      for (const n of numbers([...g.runes, g.rays].join(' '))) {
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe('<RuneSigil>', () => {
  it('uses the cyan → violet palette, never gold or yellow', () => {
    const { container } = render(<RuneSigil size={128} />);
    const stops = [...container.querySelectorAll('stop')].map((s) => s.getAttribute('stop-color'));
    expect(stops).toEqual([SIGIL_COLORS.cyanBright, SIGIL_COLORS.cyan, SIGIL_COLORS.violet]);
    expect(SIGIL_COLORS).toEqual({ cyan: '#22d3ee', cyanBright: '#67e8f9', violet: '#c084fc' });
    expect(container.innerHTML).not.toMatch(/#(?:f5c26b|ffd700|fbbf24|eab308|facc15)/i);
  });

  it('renders the variant for its size', () => {
    render(<RuneSigil size={16} />);
    render(<RuneSigil size={40} />);
    render(<RuneSigil size={256} />);
    expect(screen.getAllByTestId('rune-sigil').map((el) => el.getAttribute('data-variant'))).toEqual([
      'simple',
      'compact',
      'detailed',
    ]);
  });

  it('is decorative by default and named when given a title', () => {
    render(<RuneSigil />);
    expect(screen.getByTestId('rune-sigil').getAttribute('aria-hidden')).toBe('true');
    cleanup();
    render(<RuneSigil title="Alembic Exchange" />);
    expect(screen.getByRole('img', { name: 'Alembic Exchange' })).toBeTruthy();
  });

  it('gives each instance unique gradient ids', () => {
    const { container } = render(
      <>
        <RuneSigil />
        <RuneSigil />
      </>,
    );
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-zA-Z0-9-]+$/);
  });

  it('animated: rotates the rune ring and pulses the glow on separate layers, reduced-motion safe', () => {
    const { container } = render(<RuneSigil size={34} animated />);
    const spin = container.querySelector('.animate-sigil-spin')!;
    const pulse = container.querySelector('.animate-sigil-pulse')!;
    expect(spin.querySelector('[data-part="ring"]')).not.toBeNull();
    expect(spin.querySelector('[data-part="core"]')).toBeNull();
    for (const el of [spin, pulse]) expect(el.className).toContain('motion-reduce:animate-none');
    const css = readFileSync(app('globals.css'), 'utf8');
    expect(css).toMatch(/--animate-sigil-spin:\s*sigil-spin\s+\d+s linear infinite/);
    expect(css).toMatch(/--animate-sigil-pulse:\s*sigil-pulse\b/);
  });

  it('static instances do not animate', () => {
    const { container } = render(<RuneSigil size={28} />);
    expect(container.innerHTML).not.toMatch(/animate-/);
  });
});

describe('logo placement', () => {
  it('header shows the animated sigil beside the wordmark inside the home link', () => {
    render(
      <AccountProvider>
        <Header />
      </AccountProvider>,
    );
    const home = screen.getAllByRole('link').find((a) => a.textContent === 'Alembic Exchange')!;
    expect(home.getAttribute('href')).toBe('/');
    const sigil = within(home).getByTestId('rune-sigil');
    expect(sigil.getAttribute('data-animated')).toBe('true');
    expect(sigil.getAttribute('aria-hidden')).toBe('true');
  });

  it('footer shows a static sigil beside the brand name', () => {
    render(<Disclaimer />);
    const sigil = within(screen.getByRole('contentinfo')).getByTestId('rune-sigil');
    expect(sigil.getAttribute('data-animated')).toBe('false');
  });
});

describe('brand files (scripts/generate-brand-assets.mjs)', () => {
  it('icon.svg is the simplified sigil, in sync with the shared geometry', () => {
    const svg = readFileSync(app('icon.svg'), 'utf8');
    expect(svg).toBe(sigilSvg({ variant: 'simple', size: 32, background: '#060a1a', idPrefix: 'fav' }));
    expect(svg).toContain(SIGIL_COLORS.cyan);
    expect(svg).toContain(SIGIL_COLORS.violet);
  });

  it('ships a 32px PNG fallback, an opaque 180px apple-icon and a 1200×630 OG image', () => {
    expect(pngInfo(app('icon1.png'))).toMatchObject({ width: 32, height: 32 });
    // Colour type 2 = RGB without alpha: iOS renders transparent pixels black.
    expect(pngInfo(app('apple-icon.png'))).toEqual({ width: 180, height: 180, colorType: 2 });
    expect(pngInfo(app('opengraph-image.png'))).toMatchObject({ width: 1200, height: 630 });
    expect(readFileSync(app('opengraph-image.alt.txt'), 'utf8').trim()).toMatch(/Alembic Exchange/);
  });
});
