// Realistic vial contents (Req R8): the data-driven appearance map, the
// <VialContents> renderer, its use in every vial context, and the
// performance / reduced-motion rules it must follow.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import pricesData from '@/data/prices.json';
import elementsData from '@/data/elements.json';
import {
  APPEARANCE_ENTRIES,
  VIAL_APPEARANCES,
  buildAppearances,
  phase,
  type VialEffect,
} from '@/lib/vialAppearance';
import { VialContents } from './VialContents';
import { MiniVial } from './MiniVial';
import { Vial } from './Vial';
import { PortfolioTable } from './PortfolioTable';
import { AccountProvider } from './providers/AccountProvider';
import { MarketProvider } from './providers/MarketProvider';
import Home from '@/app/page';
import { saveAccount } from '@/lib/storage';
import type { ElementInfo } from '@/lib/types';

const prices = pricesData as { symbol: string; vialColor: string }[];
const elements = elementsData as unknown as ElementInfo[];
const byNumber = (s: string) => elements.find((e) => e.symbol === s)!.number;
const css = readFileSync(path.join(process.cwd(), 'src/app/globals.css'), 'utf8');
afterEach(cleanup);

/** Body of `@keyframes name { … }`. */
function keyframes(name: string): string {
  const start = css.indexOf(`@keyframes ${name}`);
  expect(start, name).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
  }
  throw new Error('unbalanced');
}

describe('appearance map', () => {
  it('defines every tradable element, and only those', () => {
    expect(Object.keys(VIAL_APPEARANCES).sort()).toEqual(prices.map((p) => p.symbol).sort());
    expect(Object.keys(APPEARANCE_ENTRIES).sort()).toEqual(prices.map((p) => p.symbol).sort());
    expect(Object.keys(VIAL_APPEARANCES)).toHaveLength(39);
  });

  it('ties each accent to the element vialColor in prices.json', () => {
    for (const p of prices) expect(VIAL_APPEARANCES[p.symbol].accent).toBe(p.vialColor);
  });

  it('has valid colours, a state, 1–2 effects and a sensible fill level', () => {
    for (const [symbol, a] of Object.entries(VIAL_APPEARANCES)) {
      for (const c of [a.deep, a.base, a.highlight]) expect(c, symbol).toMatch(/^#[0-9a-f]{6}$/);
      expect(['liquid', 'metal', 'powder', 'crystal', 'gas']).toContain(a.state);
      expect(a.effects.length, symbol).toBeGreaterThanOrEqual(1);
      expect(a.effects.length, symbol).toBeLessThanOrEqual(2);
      expect(new Set(a.effects).size).toBe(a.effects.length);
      expect(a.level).toBeGreaterThan(0.3);
      expect(a.level).toBeLessThan(0.8);
      expect(a.description.length).toBeGreaterThan(10);
    }
  });

  it('matches the real substances asked for', () => {
    const v = VIAL_APPEARANCES;
    const has = (s: string, e: VialEffect) => v[s].effects.includes(e);
    expect(v.Au.state).toBe('liquid');
    expect(has('Au', 'shimmer')).toBe(true);
    for (const s of ['Ag', 'Pt']) expect(has(s, 'sheen')).toBe(true);
    expect(has('Ga', 'blob')).toBe(true); // heavy silver bead (no mercury vial: Hg is corked)
    expect(has('Cu', 'swirl')).toBe(true);
    expect(has('Li', 'fizz')).toBe(true);
    expect(has('K', 'sparks')).toBe(true); // the tradable reactive alkali (Na is corked)
    expect(v.S.state).toBe('powder');
    expect(has('Nd', 'magnetic')).toBe(true);
    expect(has('U', 'glow')).toBe(true);
    expect(has('Bi', 'iridescent')).toBe(true);
  });

  it('gives each element a distinct look (no two identical entries)', () => {
    const keys = Object.values(APPEARANCE_ENTRIES).map((e) => JSON.stringify([e.base, e.effects]));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('refuses to build a vial with no appearance', () => {
    expect(() => buildAppearances([{ symbol: 'Hg', vialColor: '#ccc' }])).toThrow(/Hg/);
  });

  it('phase is deterministic and in [0, 1)', () => {
    for (let n = 1; n <= 118; n++) {
      const p = phase(n, 3);
      expect(p).toBe(phase(n, 3));
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThan(1);
    }
  });
});

describe('<VialContents>', () => {
  it.each(prices.map((p) => p.symbol))('%s renders its state and effects', (symbol) => {
    const a = VIAL_APPEARANCES[symbol];
    const { container } = render(<VialContents appearance={a} seed={byNumber(symbol)} size="hero" />);
    const liquid = container.querySelector<HTMLElement>('[data-liquid]')!;
    expect(liquid.getAttribute('data-state')).toBe(a.state);
    expect(liquid.getAttribute('data-effects')).toBe(a.effects.join(' '));
    expect(liquid.style.height).toBe(`${Math.round(a.level * 100)}%`);
    for (const el of container.querySelectorAll('span')) {
      if (!el.parentElement?.closest('[aria-hidden]')) expect(el.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('maps each effect to an animation class', () => {
    const cls: Record<VialEffect, string> = {
      shimmer: 'animate-fx-shimmer', sheen: 'animate-fx-sheen', swirl: 'animate-fx-swirl', fizz: 'animate-fx-fizz',
      sparks: 'animate-fx-spark', granules: 'animate-fx-granule', dust: 'animate-fx-dust', magnetic: 'animate-fx-field',
      glow: 'animate-fx-glow', vapour: 'animate-fx-vapour', glint: 'animate-fx-glint', blob: 'animate-fx-blob',
      iridescent: 'animate-fx-irid',
    };
    for (const [symbol, a] of Object.entries(VIAL_APPEARANCES)) {
      const { container } = render(<VialContents appearance={a} seed={1} size="hero" />);
      for (const e of a.effects) expect(container.innerHTML, `${symbol} ${e}`).toContain(cls[e]);
      cleanup();
    }
  });

  it('liquids slosh on hover; solids shift and settle', () => {
    const gold = render(<VialContents appearance={VIAL_APPEARANCES.Au} seed={79} />);
    expect(gold.container.innerHTML).toContain('group-hover:animate-fx-slosh');
    cleanup();
    const iron = render(<VialContents appearance={VIAL_APPEARANCES.Fe} seed={26} />);
    expect(iron.container.innerHTML).toContain('group-hover:animate-fx-settle');
  });

  it('scales particle counts by size, marking the extras for small/low-power screens', () => {
    const count = (size: 'cell' | 'hero') => {
      const { container } = render(<VialContents appearance={VIAL_APPEARANCES.Li} seed={3} size={size} />);
      const fizz = [...container.querySelectorAll('.animate-fx-fizz')];
      const extra = fizz.filter((el) => el.getAttribute('data-particle') === 'extra').length;
      cleanup();
      return { total: fizz.length, extra };
    };
    expect(count('cell')).toEqual({ total: 2, extra: 1 });
    expect(count('hero')).toEqual({ total: 5, extra: 2 });
  });

  it('tiles and thumbnails spawn no particles; tiles do not animate at all', () => {
    const tile = render(<VialContents appearance={VIAL_APPEARANCES.Li} seed={3} size="tile" />);
    expect(tile.container.innerHTML).not.toMatch(/animate-fx-/);
    cleanup();
    const mini = render(<VialContents appearance={VIAL_APPEARANCES.Li} seed={3} size="mini" />);
    expect(mini.container.querySelectorAll('[data-fx="particle"]').length).toBe(0);
  });

  it('staggers neighbouring vials with seeded negative delays', () => {
    const delays = [29, 30].map((n) => {
      const { container } = render(<VialContents appearance={VIAL_APPEARANCES.Cu} seed={n} />);
      const d = container.querySelector<HTMLElement>('.animate-fx-swirl')!.style.animationDelay;
      cleanup();
      return d;
    });
    expect(delays[0]).toMatch(/^-\d/);
    expect(delays[0]).not.toBe(delays[1]);
  });

  it('every animated class string has a reduced-motion fallback', () => {
    for (const a of Object.values(VIAL_APPEARANCES)) {
      const { container } = render(<VialContents appearance={a} seed={7} size="hero" />);
      for (const el of container.querySelectorAll<HTMLElement>('[class*="animate-"]')) {
        expect(el.className).toMatch(/motion-reduce:(animate-none|hidden)/);
      }
      cleanup();
    }
  });
});

describe('performance rules (R6/R8)', () => {
  const FX = [...css.matchAll(/@keyframes (fx-[a-z]+)/g)].map((m) => m[1]);

  it('defines a keyframe per contents motion', () => {
    expect(FX.sort()).toEqual(
      ['fx-blob', 'fx-dust', 'fx-field', 'fx-fizz', 'fx-glint', 'fx-glow', 'fx-granule', 'fx-irid', 'fx-settle', 'fx-shimmer', 'fx-sheen', 'fx-slosh', 'fx-spark', 'fx-swirl', 'fx-vapour', 'fx-wave'].sort(),
    );
  });

  it.each(FX)('%s animates only transform and opacity', (name) => {
    const props = [...keyframes(name).matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
    expect(props.filter((p) => p !== 'transform' && p !== 'opacity')).toEqual([]);
  });

  it('uses no filter or backdrop blur in the contents', () => {
    const src = readFileSync(path.join(process.cwd(), 'src/components/VialContents.tsx'), 'utf8');
    expect(src).not.toMatch(/(?:^|[\s'"`])(?:blur-|backdrop-|filter:|drop-shadow)/m);
  });

  it('hides contents particles under reduced motion', () => {
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(block).toMatch(/\[data-fx="particle"\]\s*{\s*opacity:\s*0\s*!important/);
  });
});

describe('vials everywhere', () => {
  beforeEach(() => localStorage.clear());

  it('exchange shelf vials hold their substance', () => {
    const gold = elements.find((e) => e.symbol === 'Au')!;
    const { container } = render(<Vial element={gold} livePrice={85500} />);
    expect(container.querySelector('[data-liquid]')!.getAttribute('data-effects')).toBe('shimmer sheen');
    expect(container.querySelector('[role="gridcell"]')!.className).toContain('group');
  });

  it('landing hero, preview and tile band all show contents', async () => {
    render(
      <MarketProvider seed={2} now={() => 0}>
        <AccountProvider>
          <Home />
        </AccountProvider>
      </MarketProvider>,
    );
    const preview = await screen.findByRole('list', { name: 'Sample of tradable vials' });
    const hero = screen.getByRole('list', { name: 'Sample live vial prices' });
    expect(hero.querySelectorAll('[data-liquid]')).toHaveLength(5);
    expect(preview.querySelectorAll('[data-liquid]').length).toBeGreaterThanOrEqual(8);
    const band = document.querySelector('[data-tiles]')!;
    expect(band.querySelectorAll('[data-liquid]')).toHaveLength(39);
  });

  it('portfolio rows show a mini vial of each holding', async () => {
    saveAccount({
      purse: 100,
      portfolio: [
        { symbol: 'Au', qtyKg: 1, avgCostPerKg: 1 },
        { symbol: 'U', qtyKg: 1, avgCostPerKg: 1 },
      ],
      tradeHistory: [],
    });
    render(
      <MarketProvider seed={2} now={() => 0}>
        <AccountProvider>
          <PortfolioTable />
        </AccountProvider>
      </MarketProvider>,
    );
    await act(async () => {});
    const minis = screen.getAllByTestId('mini-vial');
    expect(minis.map((m) => m.getAttribute('data-symbol'))).toEqual(['Au', 'U']);
    expect(minis[1].querySelector('.animate-fx-glow')).not.toBeNull();
    expect(screen.getByTestId('holding-Au').className).toContain('group');
  });

  it('MiniVial is decorative', () => {
    render(<MiniVial symbol="Cu" number={29} />);
    expect(screen.getByTestId('mini-vial').getAttribute('aria-hidden')).toBe('true');
  });
});
