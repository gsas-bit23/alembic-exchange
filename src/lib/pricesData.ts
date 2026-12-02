// Validation for bundled price data (Req 2.7). The prices file is a static
// import, so a "load failure" at runtime shows up as missing, empty or
// malformed data. Pure function: returns a typed result instead of throwing.

import { PRICE_SOURCES, type PriceRecord } from './types';

export type PricesLoadResult =
  | { ok: true; records: PriceRecord[] }
  | { ok: false; error: string };

export const PRICES_LOAD_ERROR_MESSAGE =
  'The market ledger (price data) could not be loaded. Trading is disabled until prices are available.';

const isNonEmptyString = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

function invalidReason(r: unknown, index: number): string | null {
  if (r === null || typeof r !== 'object') return `entry ${index} is not an object`;
  const p = r as Record<string, unknown>;
  if (!isNonEmptyString(p.symbol)) return `entry ${index} has no symbol`;
  if (!isNonEmptyString(p.name)) return `${p.symbol}: missing name`;
  if (typeof p.priceUsdPerKg !== 'number' || !Number.isFinite(p.priceUsdPerKg) || p.priceUsdPerKg <= 0)
    return `${p.symbol}: priceUsdPerKg must be a positive number`;
  if (!(PRICE_SOURCES as readonly unknown[]).includes(p.source))
    return `${p.symbol}: source must be one of ${PRICE_SOURCES.join(', ')}`;
  if (!isNonEmptyString(p.asOf)) return `${p.symbol}: missing asOf`;
  if (!isNonEmptyString(p.vialColor)) return `${p.symbol}: missing vialColor`;
  if (p.kind !== 'element' && p.kind !== 'mineral') return `${p.symbol}: kind must be element or mineral`;
  return null;
}

/** Validate raw prices.json content. */
export function parsePriceRecords(raw: unknown): PricesLoadResult {
  if (!Array.isArray(raw)) return { ok: false, error: 'price data is not a list' };
  if (raw.length === 0) return { ok: false, error: 'price data is empty' };
  const seen = new Set<string>();
  for (let i = 0; i < raw.length; i++) {
    const reason = invalidReason(raw[i], i);
    if (reason !== null) return { ok: false, error: reason };
    const symbol = (raw[i] as PriceRecord).symbol;
    if (seen.has(symbol)) return { ok: false, error: `duplicate symbol ${symbol}` };
    seen.add(symbol);
  }
  return { ok: true, records: (raw as PriceRecord[]).map((p) => ({ ...p })) };
}
