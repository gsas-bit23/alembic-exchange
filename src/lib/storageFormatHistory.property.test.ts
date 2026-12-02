// Property-based tests for storage, format, and tradeHistory modules.
// Feature: alembic-exchange
// Run with: npx vitest run src/lib/storageFormatHistory.property.test.ts

import { describe, it, expect, vi, beforeEach } from 'vitest';
import fc from 'fast-check';

import { saveAccount, loadAccount } from './storage';
import { formatPurse, formatLivePrice } from './format';
import { sortDescByTimestamp, filterBySymbol } from './tradeHistory';
import type { AccountState, PortfolioItem, TradeRecord } from './types';

// ─── localStorage mock ────────────────────────────────────────────────────────

// A shared in-memory store that every mock localStorage call writes to.
// Tests clear this inside each property callback to ensure isolation.
const store: Record<string, string> = {};

vi.stubGlobal('localStorage', {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => {
    store[k] = v;
  },
  removeItem: (k: string) => {
    delete store[k];
  },
});

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const symbolArb = fc.constantFrom('Au', 'Ag', 'Fe', 'Cu');
const actionArb = fc.constantFrom<'buy' | 'sell'>('buy', 'sell');

// fast-check v4: min/max must be exact 32-bit float boundaries
const posFloatArb = fc.float({ min: Math.fround(0.001), max: Math.fround(1000), noNaN: true, noDefaultInfinity: true });

const portfolioItemArb: fc.Arbitrary<PortfolioItem> = fc.record({
  symbol: symbolArb,
  qtyKg: posFloatArb,
  avgCostPerKg: posFloatArb,
});

const tradeRecordArb: fc.Arbitrary<TradeRecord> = fc.record({
  id: fc.string(),
  timestamp: fc.integer({ min: 0, max: Date.now() }),
  symbol: symbolArb,
  action: actionArb,
  qtyKg: posFloatArb,
  pricePerKg: posFloatArb,
  fee: posFloatArb,
  netCrowns: posFloatArb,
  realisedPnl: fc.option(posFloatArb, { nil: undefined }),
});

const accountStateArb: fc.Arbitrary<AccountState> = fc.record({
  purse: fc.float({ min: 0, max: Math.fround(1_000_000), noNaN: true, noDefaultInfinity: true }),
  portfolio: fc.array(portfolioItemArb, { minLength: 0, maxLength: 20 }),
  tradeHistory: fc.array(tradeRecordArb, { minLength: 0, maxLength: 20 }),
});

// ─── Property 7: Account persistence round-trip ───────────────────────────────
// Feature: alembic-exchange, Property 7: Account persistence round-trip
// **Validates: Requirements 3.8**

describe('Property 7: Account persistence round-trip', () => {
  beforeEach(() => {
    // Clear mock store between test file runs
    for (const k of Object.keys(store)) {
      delete store[k];
    }
  });

  it('saveAccount then loadAccount returns a deeply equal AccountState — **Validates: Requirements 3.8**', () => {
    fc.assert(
      fc.property(accountStateArb, (account) => {
        // Reset the store before each iteration so previous writes don't bleed in
        for (const k of Object.keys(store)) {
          delete store[k];
        }

        saveAccount(account);
        const loaded = loadAccount();

        expect(loaded.purse).toBe(account.purse);
        expect(loaded.portfolio).toHaveLength(account.portfolio.length);
        expect(loaded.tradeHistory).toHaveLength(account.tradeHistory.length);

        for (let i = 0; i < account.portfolio.length; i++) {
          expect(loaded.portfolio[i]).toEqual(account.portfolio[i]);
        }
        for (let i = 0; i < account.tradeHistory.length; i++) {
          // realisedPnl may be undefined; toEqual handles that correctly
          expect(loaded.tradeHistory[i]).toEqual(account.tradeHistory[i]);
        }
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 12: Price display format round-trip ────────────────────────────
// Feature: alembic-exchange, Property 12: Price display format round-trip
// **Validates: Requirements 1.5, 3.2**

describe('Property 12: Price display format', () => {
  const displayArb = fc.float({ min: 0, max: Math.fround(1_000_000), noNaN: true, noDefaultInfinity: true });

  it('formatPurse always starts with "◈ " — **Validates: Requirements 3.2**', () => {
    fc.assert(
      fc.property(displayArb, (n) => {
        const result = formatPurse(n);
        expect(result.startsWith('◈ ')).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('formatLivePrice always starts with "◈ " and ends with " / kg" — **Validates: Requirements 1.5**', () => {
    fc.assert(
      fc.property(displayArb, (n) => {
        const result = formatLivePrice(n);
        expect(result.startsWith('◈ ')).toBe(true);
        expect(result.endsWith(' / kg')).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 10: Trade history reverse-chronological order ─────────────────
// Feature: alembic-exchange, Property 10: Trade history reverse-chronological order
// **Validates: Requirements 4.4**

describe('Property 10: Trade history reverse-chronological order', () => {
  it('sortDescByTimestamp produces descending timestamps — **Validates: Requirements 4.4**', () => {
    fc.assert(
      fc.property(fc.array(tradeRecordArb, { minLength: 0, maxLength: 50 }), (records) => {
        const sorted = sortDescByTimestamp(records);

        // Every adjacent pair must satisfy sorted[i].timestamp >= sorted[i+1].timestamp
        for (let i = 0; i < sorted.length - 1; i++) {
          expect(sorted[i].timestamp).toBeGreaterThanOrEqual(sorted[i + 1].timestamp);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('sortDescByTimestamp does not mutate the original array — **Validates: Requirements 4.4**', () => {
    fc.assert(
      fc.property(fc.array(tradeRecordArb, { minLength: 1, maxLength: 50 }), (records) => {
        const original = records.map((r) => ({ ...r }));
        sortDescByTimestamp(records);
        // Original order and content must be unchanged
        expect(records).toHaveLength(original.length);
        for (let i = 0; i < records.length; i++) {
          expect(records[i].timestamp).toBe(original[i].timestamp);
        }
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 11: Trade history filter soundness ─────────────────────────────
// Feature: alembic-exchange, Property 11: Trade history filter soundness
// **Validates: Requirements 4.5**

describe('Property 11: Trade history filter soundness', () => {
  it('every result from filterBySymbol contains the query (case-insensitive) — **Validates: Requirements 4.5**', () => {
    fc.assert(
      fc.property(
        fc.array(tradeRecordArb, { minLength: 0, maxLength: 50 }),
        fc.string({ minLength: 1, maxLength: 10 }),
        (records, query) => {
          const results = filterBySymbol(records, query);
          for (const r of results) {
            expect(r.symbol.toLowerCase()).toContain(query.toLowerCase());
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  it('no non-matching record appears in filter results — **Validates: Requirements 4.5**', () => {
    fc.assert(
      fc.property(
        fc.array(tradeRecordArb, { minLength: 0, maxLength: 50 }),
        fc.string({ minLength: 1, maxLength: 10 }),
        (records, query) => {
          const results = filterBySymbol(records, query);
          // Compare by object reference: generated ids are not unique, so an
          // id-based check could confuse distinct records sharing an id.
          for (const r of records) {
            if (!r.symbol.toLowerCase().includes(query.toLowerCase())) {
              expect(results.includes(r)).toBe(false);
            }
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('empty query returns all records — **Validates: Requirements 4.5**', () => {
    fc.assert(
      fc.property(fc.array(tradeRecordArb, { minLength: 0, maxLength: 50 }), (records) => {
        const results = filterBySymbol(records, '');
        expect(results).toHaveLength(records.length);
        for (let i = 0; i < records.length; i++) {
          expect(results[i]).toBe(records[i]);
        }
      }),
      { numRuns: 100 },
    );
  });
});

// ─── loadAccount error signalling (Req 4.7) ──────────────────────────────────
describe('loadAccount error signalling', () => {
  beforeEach(() => {
    for (const k of Object.keys(store)) delete store[k];
  });

  it('returns defaults when nothing is stored', () => {
    expect(loadAccount()).toEqual({ purse: 10000, portfolio: [], tradeHistory: [] });
  });

  it('throws StorageError for corrupt JSON', () => {
    store['alembic-exchange:v1:account'] = '{not json';
    expect(() => loadAccount()).toThrow();
    try {
      loadAccount();
    } catch (err) {
      expect(err).toMatchObject({ kind: 'StorageError' });
    }
  });

  it.each([
    ['null', 'null'],
    ['array', '[]'],
    ['string purse', JSON.stringify({ purse: '1', portfolio: [], tradeHistory: [] })],
    ['missing tradeHistory', JSON.stringify({ purse: 1, portfolio: [] })],
  ])('throws StorageError for valid JSON with wrong shape (%s)', (_label, raw) => {
    store['alembic-exchange:v1:account'] = raw;
    let caught: unknown;
    try {
      loadAccount();
    } catch (err) {
      caught = err;
    }
    expect(caught).toMatchObject({ kind: 'StorageError', message: expect.stringMatching(/unexpected shape/) });
  });
});
