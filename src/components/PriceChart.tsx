// Session Live_Price chart for the Element_Drawer (Req 5.2).
// Inline SVG polyline: x = time since first point in session, y = crowns/kg.
// Axis labels and min/max ticks are SVG <text>; <title>/<desc> + role="img"
// give screen readers a summary. Scaling math lives in lib/chartScale.ts.

import { useId } from 'react';
import type { PricePoint } from '@/lib/marketEngine';
import { DEFAULT_CHART_BOX, formatElapsed, scaleHistory, toPolylinePoints } from '@/lib/chartScale';
import { formatLivePrice, formatPurse } from '@/lib/format';

export interface PriceChartProps {
  history: readonly PricePoint[];
  symbol: string;
  /** Element name used in the accessible title; falls back to the symbol. */
  name?: string;
  /** Line colour; defaults to the accent theme token. */
  vialColor?: string;
}

export function PriceChart({ history, symbol, name, vialColor }: PriceChartProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const box = DEFAULT_CHART_BOX;
  const { points, minPrice, maxPrice, spanMs, plot } = scaleHistory(history, box);
  const label = name ?? symbol;
  const stroke = vialColor ?? 'var(--color-accent)';
  const latest = points.length > 0 ? history.filter((p) => Number.isFinite(p.price)).at(-1) : undefined;

  const desc =
    points.length === 0
      ? 'No price data yet this session.'
      : `${points.length} price ${points.length === 1 ? 'point' : 'points'} over ${formatElapsed(spanMs)} of session time. ` +
        `Low ${formatLivePrice(minPrice)}, high ${formatLivePrice(maxPrice)}` +
        (latest ? `, latest ${formatLivePrice(latest.price)}.` : '.');

  const midY = (plot.top + plot.bottom) / 2;
  const single = points.length === 1 ? points[0] : undefined;

  return (
    <svg
      viewBox={`0 0 ${box.width} ${box.height}`}
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      className="h-auto w-full rounded-xl border border-line bg-ink/60 font-mono"
      data-symbol={symbol}
    >
      <title id={titleId}>{`${label} (${symbol}) Live_Price this session`}</title>
      <desc id={descId}>{desc}</desc>

      {/* Plot frame: left (price) and bottom (time) axes */}
      <polyline
        points={`${plot.left},${plot.top} ${plot.left},${plot.bottom} ${plot.right},${plot.bottom}`}
        fill="none"
        className="stroke-faint"
        strokeWidth={1}
      />

      {points.length >= 2 && (
        <polygon
          aria-hidden="true"
          points={`${points[0].x},${plot.bottom} ${toPolylinePoints(points)} ${points[points.length - 1].x},${plot.bottom}`}
          style={{ fill: stroke }}
          opacity={0.12}
        />
      )}
      {points.length >= 2 && (
        <polyline
          data-testid="price-line"
          points={toPolylinePoints(points)}
          fill="none"
          style={{ stroke }}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}

      {single && (
        <g data-testid="price-dot">
          <line
            x1={plot.left}
            y1={single.y}
            x2={plot.right}
            y2={single.y}
            style={{ stroke }}
            strokeWidth={1}
            strokeDasharray="4 3"
            opacity={0.6}
          />
          <circle cx={single.x} cy={single.y} r={3} style={{ fill: stroke }} />
        </g>
      )}

      {/* Price ticks (max at top, min at bottom); single value centred */}
      {points.length > 0 &&
        (maxPrice > minPrice ? (
          <>
            <text x={plot.left - 4} y={plot.top + 4} textAnchor="end" fontSize={9} className="fill-muted">
              {formatPurse(maxPrice)}
            </text>
            <text x={plot.left - 4} y={plot.bottom} textAnchor="end" fontSize={9} className="fill-muted">
              {formatPurse(minPrice)}
            </text>
          </>
        ) : (
          <text x={plot.left - 4} y={midY + 3} textAnchor="end" fontSize={9} className="fill-muted">
            {formatPurse(minPrice)}
          </text>
        ))}

      {/* Time ticks */}
      <text x={plot.left} y={plot.bottom + 12} textAnchor="start" fontSize={9} className="fill-muted">
        {formatElapsed(0)}
      </text>
      {spanMs > 0 && (
        <text x={plot.right} y={plot.bottom + 12} textAnchor="end" fontSize={9} className="fill-muted">
          {formatElapsed(spanMs)}
        </text>
      )}

      {/* Axis labels */}
      <text
        x={(plot.left + plot.right) / 2}
        y={box.height - 6}
        textAnchor="middle"
        fontSize={10}
        className="fill-fg"
      >
        Time (session)
      </text>
      <text
        x={10}
        y={midY}
        textAnchor="middle"
        fontSize={10}
        className="fill-fg"
        transform={`rotate(-90 10 ${midY})`}
      >
        ◈ / kg
      </text>
    </svg>
  );
}
