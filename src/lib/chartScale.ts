// Pure scaling helpers for PriceChart (Req 5.2).
// Maps session price history ({ t, price }) into SVG viewBox coordinates.
// Degenerate inputs (no points, a single point, zero time span, flat price)
// never produce NaN/Infinity: they collapse onto the vertical/horizontal middle.

import type { PricePoint } from './marketEngine';

export interface ChartBox {
  width: number;
  height: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
}

export interface ScaledPoint {
  x: number;
  y: number;
}

export interface ChartScale {
  points: ScaledPoint[];
  minPrice: number;
  maxPrice: number;
  /** Elapsed ms between first and last point (0 for fewer than two points). */
  spanMs: number;
  /** Plot area bounds inside the viewBox. */
  plot: { left: number; right: number; top: number; bottom: number };
}

export const DEFAULT_CHART_BOX: ChartBox = {
  width: 320,
  height: 160,
  padLeft: 72,
  padRight: 12,
  padTop: 12,
  padBottom: 36,
};

/** Rounds to 2 decimal places so SVG attribute strings stay short. */
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function scaleHistory(
  history: readonly PricePoint[],
  box: ChartBox = DEFAULT_CHART_BOX
): ChartScale {
  const plot = {
    left: box.padLeft,
    right: box.width - box.padRight,
    top: box.padTop,
    bottom: box.height - box.padBottom,
  };
  const valid = history.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.price));

  if (valid.length === 0) {
    return { points: [], minPrice: 0, maxPrice: 0, spanMs: 0, plot };
  }

  let minPrice = Infinity;
  let maxPrice = -Infinity;
  for (const p of valid) {
    if (p.price < minPrice) minPrice = p.price;
    if (p.price > maxPrice) maxPrice = p.price;
  }
  const t0 = valid[0].t;
  const spanMs = Math.max(0, valid[valid.length - 1].t - t0);
  const priceRange = maxPrice - minPrice;
  const plotW = plot.right - plot.left;
  const plotH = plot.bottom - plot.top;
  const n = valid.length;

  const points = valid.map((p, i) => {
    // Prefer time-based x; fall back to index spacing when the time span is 0.
    let fx: number;
    if (spanMs > 0) fx = (p.t - t0) / spanMs;
    else fx = n > 1 ? i / (n - 1) : 0.5;
    fx = Math.min(1, Math.max(0, fx));
    const fy = priceRange > 0 ? (p.price - minPrice) / priceRange : 0.5;
    return {
      x: round2(plot.left + fx * plotW),
      y: round2(plot.bottom - fy * plotH),
    };
  });

  return { points, minPrice, maxPrice, spanMs, plot };
}

/** Serialises points for an SVG `points` attribute: "x1,y1 x2,y2 ...". */
export function toPolylinePoints(points: readonly ScaledPoint[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}

/** Formats elapsed session time as "m:ss" (e.g. 125000 → "2:05"). */
export function formatElapsed(ms: number): string {
  const totalSec = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0;
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
