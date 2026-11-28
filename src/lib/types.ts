// Shared type definitions for Alembic Exchange.
// All ledger, market, and persistence data shapes live here (see design.md,
// "Components and Interfaces").

export interface PriceRecord {
  symbol: string;          // e.g. "Au" or "Qz" (mineral)
  name: string;
  priceUsdPerKg: number;   // Reference_Price
  source: 'USGS MCS 2026' | 'World Bank Pink Sheet';
  asOf: string;            // ISO date
  vialColor: string;       // hex, liquid fill
  kind: 'element' | 'mineral';
}

export interface ElementInfo {
  number: number;          // 1–118
  symbol: string;
  name: string;
  group: number;
  period: number;
  uses: string;            // ≤ 80 words
  tradable: boolean;
  corkReason?: string;     // shown in tooltip when !tradable
  vialColor: string;
}

export interface PortfolioItem {
  symbol: string;
  qtyKg: number;
  avgCostPerKg: number;   // gold crowns / kg
}

export interface TradeRecord {
  id: string;
  timestamp: number;      // epoch ms
  symbol: string;
  action: 'buy' | 'sell';
  qtyKg: number;
  pricePerKg: number;      // Live_Price at execution
  fee: number;            // gold crowns
  netCrowns: number;      // purse delta (negative for buys)
  realisedPnl?: number;  // sells only
}

export interface AccountState {
  purse: number;
  portfolio: PortfolioItem[];
  tradeHistory: TradeRecord[];
}

export type LedgerErrorKind = 'InsufficientCrowns' | 'InsufficientHoldings';

export interface LedgerError {
  kind: LedgerErrorKind;
  message: string;
}

export interface StorageError {
  kind: 'StorageError';
  message: string;
}
