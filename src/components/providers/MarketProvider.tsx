'use client';

// MarketProvider — session-only live market state (design.md "State
// management" §1). Reference data is bundled JSON loaded once and frozen;
// spirit tick multipliers and price history live only in React state and are
// never persisted, so a refresh resets prices to Reference_Price (Req 2.6).

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import elementsData from '@/data/elements.json';
import pricesData from '@/data/prices.json';
import type { ElementInfo, PriceRecord } from '@/lib/types';
import { parsePriceRecords, PRICES_LOAD_ERROR_MESSAGE } from '@/lib/pricesData';
import { createSeed, createSpiritRng, livePrice as computeLivePrice } from '@/lib/spiritTick';
import {
  initMarketState,
  SCHEDULER_INTERVAL_MS,
  tickDueSymbols,
  type MarketState,
  type PricePoint,
} from '@/lib/marketEngine';

/** Label shown adjacent to every Live_Price (Req 2.5). */
export const SIMULATED_MARKET_LABEL =
  '⚗ Simulated market — prices do not reflect real-time data';

// ---- Immutable reference data (module scope, loaded once) -----------------

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
  }
  return value;
}

interface ReferenceData {
  records: readonly PriceRecord[];
  bySymbol: Readonly<Record<string, PriceRecord>>;
  usdPerKg: Readonly<Record<string, number>>;
  /** Non-null when the price data failed to load/validate (Req 2.7). */
  error: string | null;
}

function buildReferenceData(raw: unknown): ReferenceData {
  const result = parsePriceRecords(raw);
  const records = result.ok ? result.records : [];
  return deepFreeze({
    records,
    bySymbol: Object.fromEntries(records.map((p) => [p.symbol, p])),
    usdPerKg: Object.fromEntries(records.map((p) => [p.symbol, p.priceUsdPerKg])),
    error: result.ok ? null : result.error,
  });
}

const BUNDLED_REFERENCE = buildReferenceData(pricesData);

export const ELEMENTS: readonly ElementInfo[] = deepFreeze(
  (elementsData as unknown as ElementInfo[]).map((e) => ({ ...e }))
);

/** Bundled reference prices; empty if the bundled data is invalid. */
export const REFERENCE_PRICES: Readonly<Record<string, PriceRecord>> = BUNDLED_REFERENCE.bySymbol;

function initialMultipliers(records: readonly PriceRecord[]): Record<string, number> {
  return Object.fromEntries(records.map((p) => [p.symbol, 1.0]));
}

// ---- Context ---------------------------------------------------------------

export interface MarketContextValue {
  referencePrices: Readonly<Record<string, PriceRecord>>;
  elements: readonly ElementInfo[];
  multipliers: Readonly<Record<string, number>>;
  priceHistory: Readonly<Record<string, readonly PricePoint[]>>;
  /** reference × multiplier; undefined for non-tradable symbols (Req 2.8). */
  livePrice: (symbol: string) => number | undefined;
  /** True while the tab is hidden and the scheduler is stopped. */
  paused: boolean;
  /** User-facing error when prices.json failed to load; null when healthy. */
  pricesError: string | null;
  /** False while price data is unavailable; all trading UI must be disabled (Req 2.7). */
  tradingEnabled: boolean;
}

const MarketContext = createContext<MarketContextValue | null>(null);

export interface MarketProviderProps {
  children: ReactNode;
  /** Fixed PRNG seed (tests). Defaults to crypto-random per session. */
  seed?: number;
  /** Clock source (tests). Defaults to Date.now. */
  now?: () => number;
  /** Raw price data (tests). Defaults to bundled prices.json. */
  pricesSource?: unknown;
}

export function MarketProvider({
  children,
  seed,
  now = Date.now,
  pricesSource = pricesData,
}: MarketProviderProps) {
  // Reference data is fixed for the provider's lifetime.
  const [reference] = useState<ReferenceData>(() =>
    pricesSource === pricesData ? BUNDLED_REFERENCE : buildReferenceData(pricesSource)
  );
  const referenceUsd = reference.usdPerKg;
  const pricesAvailable = reference.error === null;

  // Initial render is deterministic (all multipliers 1.0, no history) so the
  // server-rendered shell matches the first client render.
  const [market, setMarket] = useState<MarketState>(() => ({
    multipliers: initialMultipliers(reference.records),
    priceHistory: {},
    nextTickAt: {},
  }));
  const [paused, setPaused] = useState(false);

  const marketRef = useRef(market);
  const rngRef = useRef<(() => number) | null>(null);
  const nowRef = useRef(now);
  nowRef.current = now;

  // Session start: one seeded PRNG instance, fresh multipliers and schedule.
  useEffect(() => {
    if (!pricesAvailable) return;
    if (rngRef.current === null) {
      rngRef.current = createSpiritRng(seed ?? createSeed());
      const initial = initMarketState(referenceUsd, rngRef.current, nowRef.current());
      marketRef.current = initial;
      setMarket(initial);
    }
    // Seed is fixed for the lifetime of the session; re-seeding only on remount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Single coalesced scheduler; stopped while the document is hidden.
  useEffect(() => {
    if (!pricesAvailable) return;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const tick = () => {
      const rng = rngRef.current;
      if (rng === null) return;
      const next = tickDueSymbols(marketRef.current, referenceUsd, rng, nowRef.current());
      if (next !== marketRef.current) {
        marketRef.current = next;
        setMarket(next);
      }
    };

    const start = () => {
      if (intervalId === null) intervalId = setInterval(tick, SCHEDULER_INTERVAL_MS);
      setPaused(false);
    };
    const stop = () => {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
      setPaused(true);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') stop();
      else start();
    };

    onVisibilityChange();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (intervalId !== null) clearInterval(intervalId);
    };
    // Reference data is fixed for the provider's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { multipliers, priceHistory } = market;

  const livePrice = useCallback(
    (symbol: string): number | undefined => {
      const ref = referenceUsd[symbol];
      if (ref === undefined) return undefined;
      return computeLivePrice(ref, multipliers[symbol] ?? 1.0);
    },
    [multipliers, referenceUsd]
  );

  const value = useMemo<MarketContextValue>(
    () => ({
      referencePrices: reference.bySymbol,
      elements: ELEMENTS,
      multipliers,
      priceHistory,
      livePrice,
      paused,
      pricesError: pricesAvailable ? null : PRICES_LOAD_ERROR_MESSAGE,
      tradingEnabled: pricesAvailable,
    }),
    [reference, multipliers, priceHistory, livePrice, paused, pricesAvailable]
  );

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
}

export function useMarket(): MarketContextValue {
  const ctx = useContext(MarketContext);
  if (ctx === null) throw new Error('useMarket must be used within a MarketProvider');
  return ctx;
}
