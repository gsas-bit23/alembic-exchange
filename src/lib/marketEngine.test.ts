import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { createSpiritRng, livePrice } from './spiritTick';
import {
  drawTickDelay,
  initMarketState,
  MAX_TICK_DELAY_MS,
  MIN_TICK_DELAY_MS,
  PRICE_HISTORY_CAP,
  pushHistory,
  tickDueSymbols,
} from './marketEngine';

const refs = { Au: 85500, Cu: 9.2, Fe: 0.11 };

describe('marketEngine', () => {
  it('starts every multiplier at 1.0 with per-symbol delays in [15s, 60s]', () => {
    const s = initMarketState(refs, createSpiritRng(1), 0);
    for (const sym of Object.keys(refs)) {
      expect(s.multipliers[sym]).toBe(1);
      expect(s.priceHistory[sym]).toEqual([{ t: 0, price: refs[sym as keyof typeof refs] }]);
      expect(s.nextTickAt[sym]).toBeGreaterThanOrEqual(MIN_TICK_DELAY_MS);
      expect(s.nextTickAt[sym]).toBeLessThanOrEqual(MAX_TICK_DELAY_MS);
    }
  });

  it('does nothing before any symbol is due', () => {
    const rng = createSpiritRng(2);
    const s = initMarketState(refs, rng, 0);
    expect(tickDueSymbols(s, refs, rng, MIN_TICK_DELAY_MS - 1)).toBe(s);
  });

  it('ticks only due symbols and reschedules them', () => {
    const rng = createSpiritRng(3);
    const s = initMarketState(refs, rng, 0);
    const now = Math.min(...Object.values(s.nextTickAt));
    const next = tickDueSymbols(s, refs, rng, now);
    for (const sym of Object.keys(refs)) {
      const due = s.nextTickAt[sym] <= now;
      expect(next.priceHistory[sym].length).toBe(due ? 2 : 1);
      if (due) {
        expect(next.nextTickAt[sym]).toBeGreaterThanOrEqual(now + MIN_TICK_DELAY_MS);
        expect(next.priceHistory[sym][1].price).toBe(livePrice(refs[sym as keyof typeof refs], next.multipliers[sym]));
      } else {
        expect(next.nextTickAt[sym]).toBe(s.nextTickAt[sym]);
      }
    }
  });

  it('is reproducible with a fixed seed', () => {
    const run = () => {
      const rng = createSpiritRng(42);
      let s = initMarketState(refs, rng, 0);
      for (let t = 0; t <= 600_000; t += 1000) s = tickDueSymbols(s, refs, rng, t);
      return s;
    };
    expect(run()).toEqual(run());
  });

  it('caps price history at 120 points, keeping the newest', () => {
    let h = [{ t: 0, price: 1 }];
    for (let i = 1; i <= 200; i++) h = pushHistory(h, { t: i, price: i });
    expect(h).toHaveLength(PRICE_HISTORY_CAP);
    expect(h[h.length - 1].t).toBe(200);
    expect(h[0].t).toBe(200 - PRICE_HISTORY_CAP + 1);
  });

  it('keeps multipliers within [0.5, 2.0] over long simulated sessions', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const rng = createSpiritRng(seed);
        let s = initMarketState(refs, rng, 0);
        for (let t = 0; t <= 3_600_000; t += 15_000) s = tickDueSymbols(s, refs, rng, t);
        return Object.values(s.multipliers).every((m) => m >= 0.5 && m <= 2.0);
      }),
      { numRuns: 100 }
    );
  });

  it('draws delays uniformly within bounds', () => {
    expect(drawTickDelay(() => 0)).toBe(MIN_TICK_DELAY_MS);
    expect(drawTickDelay(() => 0.999999)).toBeLessThanOrEqual(MAX_TICK_DELAY_MS);
  });
});
