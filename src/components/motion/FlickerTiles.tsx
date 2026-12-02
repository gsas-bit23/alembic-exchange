'use client';
// Periodic-table tiles that flicker in, one after another, like spectral
// lamps catching light as they scroll into view (redesign Req R1.5).
// Reduced motion: tiles render fully lit with no flicker.
import { motion, useReducedMotion } from 'motion/react';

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
}

export function FlickerTiles({ tiles, className, size = 'md' }: FlickerTilesProps) {
  const reduce = useReducedMotion() ?? false;
  const box = size === 'sm' ? 'size-12 text-base' : 'size-16 text-xl sm:size-[4.5rem]';
  return (
    <ul className={['flex flex-wrap justify-center gap-2', className].filter(Boolean).join(' ')}>
      {tiles.map((t, i) => (
        <motion.li
          key={t.symbol}
          className={`relative grid ${box} place-items-center rounded-xl border border-line-strong bg-surface/80 font-display font-semibold text-fg`}
          style={{ boxShadow: `0 0 18px -4px ${t.color}99, inset 0 0 14px -6px ${t.color}` }}
          initial={reduce ? false : { opacity: 0, scale: 0.9 }}
          whileInView={
            reduce
              ? { opacity: 1 }
              : { opacity: [0, 0.9, 0.25, 1, 0.6, 1], scale: [0.9, 1, 1, 1, 1, 1] }
          }
          viewport={{ once: true, margin: '0px 0px -8% 0px' }}
          transition={{ duration: 0.9, delay: (i % 12) * 0.07, times: [0, 0.2, 0.35, 0.55, 0.7, 1] }}
        >
          <span aria-hidden="true" className="absolute top-1 left-1.5 font-mono text-[0.6rem] font-normal text-muted">
            {t.number}
          </span>
          <span aria-hidden="true">{t.symbol}</span>
          <span className="sr-only">{t.name}</span>
        </motion.li>
      ))}
    </ul>
  );
}

export default FlickerTiles;
