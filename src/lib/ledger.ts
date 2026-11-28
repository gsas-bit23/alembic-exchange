// Pure ledger logic for Alembic Exchange.
// No React, no side effects — all functions are pure and directly testable.
// See design.md "Ledger design" and "Correctness Properties" sections.

import type {
  AccountState,
  PortfolioItem,
  TradeRecord,
  LedgerError,
} from './types';

// ─── Constants ────────────────────────────────────────────────────────────────

export const FEE_RATE = 0.005; // 0.5% per trade
export const STARTING_PURSE = 10_000; // gold crowns

// ─── Default state ────────────────────────────────────────────────────────────

/**
 * Returns the initial AccountState for a new user.
 * Satisfies Req 3.1 (purse initialises to 10,000 gold crowns).
 */
export function defaultAccount(): AccountState {
  return { purse: STARTING_PURSE, portfolio: [], tradeHistory: [] };
}

// ─── Validation (pure — returns error or null) ────────────────────────────────

/**
 * Returns an InsufficientCrowns error if the account cannot afford the buy,
 * or null if the trade is valid.
 * Satisfies Req 3.6.
 */
export function validateBuy(
  account: AccountState,
  _symbol: string,
  qtyKg: number,
  pricePerKg: number,
): LedgerError | null {
  const cost = qtyKg * pricePerKg * (1 + FEE_RATE);
  if (account.purse < cost) {
    return {
      kind: 'InsufficientCrowns',
      message: `Insufficient gold crowns. Need ◈ ${cost.toFixed(2)}, have ◈ ${account.purse.toFixed(2)}.`,
    };
  }
  return null;
}

/**
 * Returns an InsufficientHoldings error if the account does not hold enough
 * of the symbol, or null if the trade is valid.
 * Satisfies Req 3.7.
 */
export function validateSell(
  account: AccountState,
  symbol: string,
  qtyKg: number,
): LedgerError | null {
  const holding = account.portfolio.find((p) => p.symbol === symbol);
  if (!holding || holding.qtyKg < qtyKg) {
    const heldQty = holding ? holding.qtyKg : 0;
    return {
      kind: 'InsufficientHoldings',
      message: `Insufficient holdings. Want to sell ${qtyKg} kg, holding ${heldQty} kg of ${symbol}.`,
    };
  }
  return null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

// ─── Trade execution (pure — returns new AccountState) ────────────────────────

/**
 * Executes a buy, deducting cost + fee from the purse and updating the
 * portfolio with weighted-average cost accounting.
 *
 * Precondition: validateBuy returned null.
 * Satisfies Req 3.3, 3.5, 4.1.
 */
export function executeBuy(
  account: AccountState,
  symbol: string,
  qtyKg: number,
  pricePerKg: number,
): AccountState {
  const fee = qtyKg * pricePerKg * FEE_RATE;
  const total = qtyKg * pricePerKg;
  const netCrowns = -(total + fee); // negative: purse decreases

  // Update portfolio (weighted average cost)
  const existingIdx = account.portfolio.findIndex((p) => p.symbol === symbol);
  let newPortfolio: PortfolioItem[];

  if (existingIdx >= 0) {
    const existing = account.portfolio[existingIdx];
    const newQty = existing.qtyKg + qtyKg;
    const newAvgCost =
      (existing.qtyKg * existing.avgCostPerKg + qtyKg * pricePerKg) / newQty;
    newPortfolio = account.portfolio.map((item, idx) =>
      idx === existingIdx
        ? { ...item, qtyKg: newQty, avgCostPerKg: newAvgCost }
        : item,
    );
  } else {
    newPortfolio = [
      ...account.portfolio,
      { symbol, qtyKg, avgCostPerKg: pricePerKg },
    ];
  }

  const record: TradeRecord = {
    id: generateId(),
    timestamp: Date.now(),
    symbol,
    action: 'buy',
    qtyKg,
    pricePerKg,
    fee,
    netCrowns,
    // realisedPnl intentionally omitted for buys
  };

  return {
    purse: account.purse + netCrowns,
    portfolio: newPortfolio,
    tradeHistory: [record, ...account.tradeHistory],
  };
}

/**
 * Executes a sell, crediting proceeds minus fee to the purse, recording
 * realised P&L, and removing the holding if quantity reaches 0.
 *
 * Precondition: validateSell returned null.
 * Satisfies Req 3.4, 3.5, 4.2.
 */
export function executeSell(
  account: AccountState,
  symbol: string,
  qtyKg: number,
  pricePerKg: number,
): AccountState {
  const holding = account.portfolio.find((p) => p.symbol === symbol)!;
  const fee = qtyKg * pricePerKg * FEE_RATE;
  const total = qtyKg * pricePerKg;
  const netCrowns = total - fee; // positive: purse increases
  const realisedPnl = (pricePerKg - holding.avgCostPerKg) * qtyKg - fee;

  // Update portfolio: reduce qty or remove entirely
  const newQty = holding.qtyKg - qtyKg;
  const newPortfolio: PortfolioItem[] =
    newQty <= 0
      ? account.portfolio.filter((p) => p.symbol !== symbol)
      : account.portfolio.map((p) =>
          p.symbol === symbol ? { ...p, qtyKg: newQty } : p,
        );

  const record: TradeRecord = {
    id: generateId(),
    timestamp: Date.now(),
    symbol,
    action: 'sell',
    qtyKg,
    pricePerKg,
    fee,
    netCrowns,
    realisedPnl,
  };

  return {
    purse: account.purse + netCrowns,
    portfolio: newPortfolio,
    tradeHistory: [record, ...account.tradeHistory],
  };
}

// ─── Portfolio analytics (pure) ───────────────────────────────────────────────

/**
 * Returns the total current market value of the portfolio.
 * Symbols not present in `prices` are skipped (not counted as 0).
 * Satisfies Req 4.1.
 */
export function portfolioValue(
  portfolio: PortfolioItem[],
  prices: Record<string, number>,
): number {
  return portfolio.reduce((sum, item) => {
    const price = prices[item.symbol];
    if (price === undefined) return sum;
    return sum + item.qtyKg * price;
  }, 0);
}

/**
 * Returns the unrealised P&L for a single portfolio item at the given live price.
 * Satisfies Req 4.2.
 */
export function unrealisedPnl(
  item: PortfolioItem,
  currentPricePerKg: number,
): number {
  return (currentPricePerKg - item.avgCostPerKg) * item.qtyKg;
}
