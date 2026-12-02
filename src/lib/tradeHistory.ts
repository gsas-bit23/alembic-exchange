// Pure filtering and sorting helpers for TradeRecord arrays.
// Does not mutate input arrays.
// Requirements: 4.4, 4.5

import type { TradeRecord } from './types';

/**
 * Returns a new array sorted descending by timestamp (most recent first).
 * Does NOT mutate the input array.
 * Requirements: 4.4
 */
export function sortDescByTimestamp(records: TradeRecord[]): TradeRecord[] {
  return [...records].sort((a, b) => b.timestamp - a.timestamp);
}

/**
 * Returns records whose symbol matches the query (case-insensitive).
 * An empty query string returns all records unchanged.
 * Requirements: 4.5
 */
export function filterBySymbol(
  records: TradeRecord[],
  query: string
): TradeRecord[] {
  if (query === '') return records;
  const normalised = query.toLowerCase();
  return records.filter((r) => r.symbol.toLowerCase().includes(normalised));
}

/** Resolves a symbol to one or more display names (e.g. element and mineral name). */
export type NameLookup = (symbol: string) => string | readonly string[] | undefined;

/**
 * Returns records whose symbol OR element name contains the query
 * (case-insensitive, surrounding whitespace ignored). A blank query returns
 * all records unchanged. Does NOT mutate the input array.
 * Requirements: 4.5
 */
export function filterByElement(
  records: TradeRecord[],
  query: string,
  nameOf: NameLookup
): TradeRecord[] {
  const normalised = query.trim().toLowerCase();
  if (normalised === '') return records;
  return records.filter((r) => {
    if (r.symbol.toLowerCase().includes(normalised)) return true;
    const names = nameOf(r.symbol);
    const list = names === undefined ? [] : typeof names === 'string' ? [names] : names;
    return list.some((n) => n.toLowerCase().includes(normalised));
  });
}
