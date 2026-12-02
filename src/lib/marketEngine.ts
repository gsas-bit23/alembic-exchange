// Market scheduling engine — pure state transitions for the spirit tick
// scheduler (no React, no timers, no I/O). MarketProvider drives these from a
// single setInterval(1000). See design.md "Spirit tick engine design".
// Requirements 2.3, 2.4, 2.6, 2.8.

import { livePrice, nextMultiplier } from './spiritTick';

export const MIN_TICK_DELAY_MS = 15_000;
export const MAX_TICK_DELAY_MS = 60_000;
export const PRICE_HISTORY_CAP = 120;
export const SCHEDULER_INTERVAL_MS = 1_000;

export interface PricePoint {
  t: number;     // epoch ms
  price: number; // Live_Price at t
}

export interface MarketState {
  multipliers: Record<string, number>;
  priceHistory: Record<string, PricePoint[]>;
  nextTickAt: Record<string, number>; // epoch ms when each symbol is due
}

/** Uniform delay in [15s, 60s] (Req 2.3). */
export function drawTickDelay(rng: () => number): number {
  return MIN_TICK_DELAY_MS + rng() * (MAX_TICK_DELAY_MS - MIN_TICK_DELAY_MS);
}

/** Append a point, keeping at most `cap` most-recent points. Does not mutate. */
export function pushHistory(
  history: readonly PricePoint[],
  point: PricePoint,
  cap: number = PRICE_HISTORY_CAP
): PricePoint[] {
  const next = [...history, point];
  return next.length > cap ? next.slice(next.length - cap) : next;
}

/**
 * Fresh session state: every multiplier is 1.0 (Live_Price = Reference_Price),
 * history seeded with the reference price, and each symbol gets its own
 * initial delay.
 */
export function initMarketState(
  referencePrices: Readonly<Record<string, number>>,
  rng: () => number,
  now: number
): MarketState {
  const multipliers: Record<string, number> = {};
  const priceHistory: Record<string, PricePoint[]> = {};
  const nextTickAt: Record<string, number> = {};
  for (const symbol of Object.keys(referencePrices)) {
    multipliers[symbol] = 1.0;
    priceHistory[symbol] = [{ t: now, price: referencePrices[symbol] }];
    nextTickAt[symbol] = now + drawTickDelay(rng);
  }
  return { multipliers, priceHistory, nextTickAt };
}

/**
 * Advance every symbol whose tick is due at `now`: step its multiplier with
 * the shared PRNG, record the new Live_Price, and draw a new delay.
 * Returns the same object when nothing is due (cheap no-op re-render check).
 */
export function tickDueSymbols(
  state: MarketState,
  referencePrices: Readonly<Record<string, number>>,
  rng: () => number,
  now: number
): MarketState {
  let next: MarketState | null = null;
  // Iterate in a stable order so a fixed seed gives a reproducible sequence.
  for (const symbol of Object.keys(state.nextTickAt).sort()) {
    if (state.nextTickAt[symbol] > now) continue;
    const ref = referencePrices[symbol];
    if (ref === undefined) continue;
    if (next === null) {
      next = {
        multipliers: { ...state.multipliers },
        priceHistory: { ...state.priceHistory },
        nextTickAt: { ...state.nextTickAt },
      };
    }
    const m = nextMultiplier(next.multipliers[symbol] ?? 1.0, rng);
    next.multipliers[symbol] = m;
    next.priceHistory[symbol] = pushHistory(next.priceHistory[symbol] ?? [], {
      t: now,
      price: livePrice(ref, m),
    });
    next.nextTickAt[symbol] = now + drawTickDelay(rng);
  }
  return next ?? state;
}
