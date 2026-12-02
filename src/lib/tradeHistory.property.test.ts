// Property tests for filterByElement (name-or-symbol trade history filter).
// Feature: alembic-exchange, Property 11: Trade history filter soundness
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { filterByElement } from './tradeHistory';
import type { TradeRecord } from './types';

const NAMES: Record<string, string[]> = {
  Au: ['Gold'],
  Ag: ['Silver'],
  Cu: ['Copper'],
  Si: ['Quartz (high-purity silica)', 'Silicon'],
};
const nameOf = (s: string) => NAMES[s];

const recordArb: fc.Arbitrary<TradeRecord> = fc.record({
  id: fc.uuid(),
  timestamp: fc.integer({ min: 0, max: 2_000_000_000_000 }),
  symbol: fc.constantFrom('Au', 'Ag', 'Cu', 'Si', 'Zz'),
  action: fc.constantFrom<'buy' | 'sell'>('buy', 'sell'),
  qtyKg: fc.double({ min: 0.001, max: 1000, noNaN: true }),
  pricePerKg: fc.double({ min: 0.01, max: 2e5, noNaN: true }),
  fee: fc.double({ min: 0, max: 1e4, noNaN: true }),
  netCrowns: fc.double({ min: -1e6, max: 1e6, noNaN: true }),
});

// Queries drawn from substrings of real names/symbols (with random case) plus noise.
const queryArb = fc.oneof(
  fc
    .constantFrom('Au', 'Ag', 'Cu', 'Si', 'Zz', ...Object.values(NAMES).flat())
    .chain((s) =>
      fc
        .tuple(fc.nat({ max: s.length - 1 }), fc.nat({ max: s.length - 1 }), fc.boolean())
        .map(([a, b, upper]) => {
          const sub = s.slice(Math.min(a, b), Math.max(a, b) + 1);
          return upper ? sub.toUpperCase() : sub.toLowerCase();
        }),
    ),
  fc.string({ minLength: 1, maxLength: 4 }),
);

function matches(r: TradeRecord, q: string): boolean {
  const n = q.trim().toLowerCase();
  return [r.symbol, ...(NAMES[r.symbol] ?? [])].some((s) => s.toLowerCase().includes(n));
}

describe('Property 11: Trade history filter soundness (name or symbol)', () => {
  it('returns exactly the records whose symbol or name contains the query, in order — **Validates: Requirements 4.5**', () => {
    fc.assert(
      fc.property(fc.array(recordArb, { maxLength: 30 }), queryArb, (records, q) => {
        const result = filterByElement(records, q, nameOf);
        if (q.trim() === '') {
          expect(result).toEqual(records);
        } else {
          expect(result).toEqual(records.filter((r) => matches(r, q)));
        }
      }),
    );
  });
});

describe('filterByElement examples', () => {
  const rec = (symbol: string): TradeRecord => ({
    id: symbol, timestamp: 1, symbol, action: 'buy', qtyKg: 1, pricePerKg: 1, fee: 0, netCrowns: -1,
  });
  const records = [rec('Au'), rec('Cu'), rec('Si')];

  it('matches by name case-insensitively, including secondary names', () => {
    expect(filterByElement(records, 'GOLD', nameOf).map((r) => r.symbol)).toEqual(['Au']);
    expect(filterByElement(records, 'silicon', nameOf).map((r) => r.symbol)).toEqual(['Si']);
    expect(filterByElement(records, 'quartz', nameOf).map((r) => r.symbol)).toEqual(['Si']);
  });

  it('matches by symbol and treats blank queries as no filter', () => {
    expect(filterByElement(records, 'cu', nameOf).map((r) => r.symbol)).toEqual(['Cu']);
    expect(filterByElement(records, '   ', nameOf)).toBe(records);
  });
});
