'use client';
// Periodic-table tiles that flicker in, one after another, like spectral
// lamps catching light as they scroll into view (redesign Req R1.5).
//
// Performance (R6): one IntersectionObserver for the whole band sets
// `data-lit`; each tile then runs the CSS `tile-in` keyframes (opacity and
// transform only) with a staggered delay. Until then the tiles sit paused on
// their first keyframe. Memoised, so market ticks never re-render the band.
// Reduced motion: tiles render fully lit with no flicker (globals.css).
import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { VialAppearance } from '@/lib/vialAppearance';
import { VialContents } from '../VialContents';

export interface FlickerTile {
  number: number;
  symbol: string;
  name: string;
  /** Potion colour (element vialColor). */
  color: string;
}

export interface FlickerTilesProps {
  tiles: readonly FlickerTile[];
  className?: string;
  /** Size preset. */
  size?: 'sm' | 'md';
  /** Optional substance swatches keyed by symbol (static, no animation). */
  appearances?: Readonly<Record<string, VialAppearance>>;
}

function FlickerTilesImpl({ tiles, className, size = 'md', appearances }: FlickerTilesProps) {
  const ref = useRef<HTMLUListElement>(null);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || lit) return;
    if (typeof IntersectionObserver === 'undefined') {
      setLit(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLit(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [lit]);

  const box = size === 'sm' ? 'size-12 text-base' : 'size-16 text-xl sm:size-[4.5rem]';
  return (
    <ul
      ref={ref}
      data-tiles=""
      data-lit={lit ? '' : undefined}
      className={['flex flex-wrap justify-center gap-2', className].filter(Boolean).join(' ')}
    >
      {tiles.map((t, i) => (
        <li
          key={t.symbol}
          className={`relative grid ${box} animate-tile-in place-items-center rounded-xl border border-line-strong bg-surface/80 font-display font-semibold text-fg motion-reduce:animate-none`}
          style={
            {
              boxShadow: `0 0 18px -4px ${t.color}99, inset 0 0 14px -6px ${t.color}`,
              animationDelay: `${(i % 12) * 70}ms`,
            } as CSSProperties
          }
        >
          {/* A static swatch of the real substance along the tile's base. */}
          {appearances?.[t.symbol] && (
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[30%] overflow-hidden rounded-b-xl opacity-80">
              <VialContents appearance={appearances[t.symbol]} seed={t.number} size="tile" className="!h-full" />
            </span>
          )}
          <span aria-hidden="true" className="absolute top-1 left-1.5 font-mono text-[0.6rem] font-normal text-muted">
            {t.number}
          </span>
          <span aria-hidden="true" className="relative rounded bg-ink/70 px-0.5">
            {t.symbol}
          </span>
          <span className="sr-only">{t.name}</span>
        </li>
      ))}
    </ul>
  );
}

export const FlickerTiles = memo(FlickerTilesImpl);

export default FlickerTiles;
