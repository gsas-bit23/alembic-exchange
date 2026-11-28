// Property-based tests for the pure ledger logic.
// Run with: npx vitest run src/lib/ledger.property.test.ts

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  FEE_RATE,
  defaultAccount,
  executeBuy,
  executeSell,
  validateBuy,
  validateSell,
  portfolioValue,
  unrealisedPnl,
} from './ledger';
import type { AccountState, PortfolioItem } from './types';

const TOL = 1e-9;

// Generators: positive, well-behaved 32-bit floats
// fast-check v4 requires min/max to be exact 32-bit float values
const qtyArb = fc.float({ min: Math.fround(0.001), max: Math.fround(1000), noNaN: true });
const priceArb = fc.float({ min: Math.fround(0.001), max: Math.fround(1000), noNaN: true });

function approx(a: number, b: number, tol = TOL) {
  expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);
}

const symbolArb = fc.constantFrom('Au', 'Fe', 'Qz', 'C');

describe('Ledger properties', () => {
  // ─── Property 3: Transaction fee formula ─────────────────────────────

  it('fee equals qtyKg * pricePerKg * 0.005 for any valid buy — **Validates: Requirements 3.5**', () => {
    fc.assert(
      fc.property(symbolArb, qtyArb, priceArb, (symbol, qtyKg, pricePerKg) => {
        const account: AccountState = {
          purse: 1_000_000,
          portfolio: [],
          tradeHistory: [],
        };
        const next = executeBuy(account, symbol, qtyKg, pricePerKg);
        const buy = next.tradeHistory[0];
        approx(buy.fee, qtyKg * pricePerKg * FEE_RATE);
      }),
      { numRuns: 100 },
    );
  });

  // ─── Property 4: Weighted average cost ───────────────────────────────

  it('avgCostPerKg equals weighted average after two sequential buys — **Validates: Requirements 3.3**', () => {
    fc.assert(
      fc.property(
        symbolArb,
        qtyArb,
        priceArb,
        qtyArb,
        priceArb,
        (symbol, qty1, price1, qty2, price2) => {
          const account: AccountState = {
            purse: 1_000_000,
            portfolio: [],
            tradeHistory: [],
          };
          const afterFirst = executeBuy(account, symbol, qty1, price1);
          const afterSecond = executeBuy(afterFirst, symbol, qty2, price2);
          const item = afterSecond.portfolio.find((p) => p.symbol === symbol);
          expect(item).toBeDefined();
          approx(item!.avgCostPerKg, (qty1 * price1 + qty2 * price2) / (qty1 + qty2));
        },
      ),
      { numRuns: 100 },
    );
  });

  // ─── Property 5: Ledger conservation ─────────────────────────────────

  it('purse decreases by cost + fee on buy — **Validates: Requirements 3.3**', () => {
    fc.assert(
      fc.property(symbolArb, qtyArb, priceArb, (symbol, qtyKg, pricePerKg) => {
        const account: AccountState = {
          purse: 1_000_000,
          portfolio: [],
          tradeHistory: [],
        };
        const next = executeBuy(account, symbol, qtyKg, pricePerKg);
        approx(
          next.purse,
          account.purse - qtyKg * pricePerKg - qtyKg * pricePerKg * FEE_RATE,
        );
      }),
      { numRuns: 100 },
    );
  });

  it('purse increases by proceeds minus fee on sell — **Validates: Requirements 3.4**', () => {
    fc.assert(
      fc.property(
        symbolArb,
        qtyArb,
        priceArb,
        priceArb,
        (symbol, qtyKg, buyPrice, sellPrice) => {
          const account: AccountState = {
            purse: 1_000_000,
            portfolio: [],
            tradeHistory: [],
          };
          const afterBuy = executeBuy(account, symbol, qtyKg, buyPrice);
          const afterSell = executeSell(afterBuy, symbol, qtyKg, sellPrice);
          approx(
            afterSell.purse,
            afterBuy.purse + qtyKg * sellPrice - qtyKg * sellPrice * FEE_RATE,
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  // ─── Property 6: Insufficient balance rejection ───────────────────────

  it('validateBuy rejects when purse is too small — **Validates: Requirements 3.6**', () => {
    fc.assert(
      fc.property(symbolArb, qtyArb, priceArb, (symbol, qtyKg, pricePerKg) => {
        const cost = qtyKg * pricePerKg * (1 + FEE_RATE);
        const account: AccountState = {
          purse: cost * 0.5, // deliberately insufficient
          portfolio: [],
          tradeHistory: [],
        };
        const err = validateBuy(account, symbol, qtyKg, pricePerKg);
        expect(err).not.toBeNull();
        expect(err!.kind).toBe('InsufficientCrowns');
      }),
      { numRuns: 100 },
    );
  });

  it('validateSell rejects when holdings are absent or too small — **Validates: Requirements 3.7**', () => {
    fc.assert(
      fc.property(symbolArb, qtyArb, qtyArb, (symbol, heldQty, sellQty) => {
        // Absent holding case
        const empty: AccountState = {
          purse: 1_000_000,
          portfolio: [],
          tradeHistory: [],
        };
        const errAbsent = validateSell(empty, symbol, sellQty);
        expect(errAbsent).not.toBeNull();
        expect(errAbsent!.kind).toBe('InsufficientHoldings');

        // Too-small holding case (sellQty strictly exceeds heldQty)
        fc.pre(sellQty > heldQty);
        const held: AccountState = {
          purse: 1_000_000,
          portfolio: [{ symbol, qtyKg: heldQty, avgCostPerKg: 10 }],
          tradeHistory: [],
        };
        const errSmall = validateSell(held, symbol, sellQty);
        expect(errSmall).not.toBeNull();
        expect(errSmall!.kind).toBe('InsufficientHoldings');
      }),
      { numRuns: 100 },
    );
  });

  // ─── Property 8: Per-item unrealised P&L ─────────────────────────────

  it('unrealisedPnl equals (currentPrice - avgCost) * qty — **Validates: Requirements 4.2**', () => {
    fc.assert(
      fc.property(
        symbolArb,
        qtyArb,
        fc.float({ min: Math.fround(0.001), max: Math.fround(5000), noNaN: true }),
        priceArb,
        (symbol, qtyKg, avgCostPerKg, currentPrice) => {
          const item: PortfolioItem = { symbol, qtyKg, avgCostPerKg };
          approx(
            unrealisedPnl(item, currentPrice),
            (currentPrice - avgCostPerKg) * qtyKg,
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  // ─── Property 9: Portfolio P&L additivity ─────────────────────────────

  it('portfolioValue equals sum of qty * price over priced items — **Validates: Requirements 4.3**', () => {
    const portfolioArb = fc.array(
      fc.record({
        symbol: symbolArb,
        qtyKg: qtyArb,
        avgCostPerKg: priceArb,
      }),
      { minLength: 0, maxLength: 20 },
    );
    const pricesArb = fc.record({
      Au: fc.option(priceArb, { nil: undefined }),
      Fe: fc.option(priceArb, { nil: undefined }),
      Qz: fc.option(priceArb, { nil: undefined }),
      C: fc.option(priceArb, { nil: undefined }),
    });
    fc.assert(
      fc.property(portfolioArb, pricesArb, (portfolio, prices) => {
        const expected = portfolio.reduce((sum, item) => {
          const price = prices[item.symbol as keyof typeof prices];
          return price === undefined ? sum : sum + item.qtyKg * price;
        }, 0);
        approx(portfolioValue(portfolio, prices as Record<string, number>), expected);
      }),
      { numRuns: 100 },
    );
  });
});

// Sanity: default account per Req 3.1
describe('defaultAccount', () => {
  it('starts with 10,000 crowns and empty portfolio', () => {
    const acc = defaultAccount();
    expect(acc.purse).toBe(10_000);
    expect(acc.portfolio).toHaveLength(0);
    expect(acc.tradeHistory).toHaveLength(0);
  });
});
