// Pure formatting helpers for Alembic Exchange.
// No external imports needed — relies only on built-in Intl/Number APIs.

/**
 * Formats a gold crown amount as "◈ X,XXX.XX".
 * e.g. formatPurse(10000) → "◈ 10,000.00"
 * Requirements: 3.2
 */
export function formatPurse(crowns: number): string {
  return (
    '◈ ' +
    crowns.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

/**
 * Formats a live price per kg as "◈ X.XX / kg".
 * e.g. formatLivePrice(1.23) → "◈ 1.23 / kg"
 * Requirements: 1.5
 */
export function formatLivePrice(pricePerKg: number): string {
  return (
    '◈ ' +
    pricePerKg.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) +
    ' / kg'
  );
}
