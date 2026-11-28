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
