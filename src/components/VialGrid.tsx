'use client';

// The 118-cell periodic-table shelf (Req 1.1–1.5). ARIA structure:
// role="grid" > role="row" > role="gridcell". Rows use `display: contents`
// so every cell is placed directly on the parent 18-column CSS grid.
// Keyboard (Req 1.6, 1.8, 6.10): the grid is a single Tab stop (roving
// tabindex); arrow keys / Home / End move focus between cells via
// `nextGridIndex`, and Enter / Space open the Element_Drawer for tradable vials.

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { ElementInfo } from '@/lib/types';
import { buildGridRows, isGridNavKey, nextGridIndex } from '@/lib/gridLayout';
import { Vial } from './Vial';
import { SimulatedMarketLabel } from './SimulatedMarketLabel';
import { useMarket } from './providers/MarketProvider';
import { usePauseOffscreen } from './motion/usePauseOffscreen';

export interface VialGridProps {
  elements: readonly ElementInfo[];
  /** Live_Price lookup; undefined for non-tradable symbols. */
  livePrice: (symbol: string) => number | undefined;
  /** Opens the Element_Drawer for a tradable vial. */
  onOpen: (element: ElementInfo) => void;
  /** When false (price data unavailable, Req 2.7) vials do not open. */
  tradingEnabled?: boolean;
}

export function VialGrid({ elements, livePrice, onOpen, tradingEnabled = true }: VialGridProps) {
  const rows = useMemo(() => buildGridRows(elements), [elements]);
  // Cells flattened in reading order; indices match `activeIndex` and `cellRefs`.
  const cells = useMemo(() => rows.flatMap((r) => r.cells), [rows]);
  const positions = useMemo(() => cells.map((c) => c.position), [cells]);
  // Roving-focus key: index of the cell in visual reading order (row, then column).
  const [activeIndex, setActiveIndex] = useState(0);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  // Per-cell props that never change between renders (R6): stable ref
  // callbacks, focus handlers and grid placement, so memoised <Vial>s only
  // re-render when their own price or focus state changes on a market tick.
  const cellProps = useMemo(
    () =>
      cells.map(({ position }, i) => ({
        ref: (node: HTMLDivElement | null) => {
          cellRefs.current[i] = node;
        },
        onFocus: () => setActiveIndex(i),
        style: { gridColumn: position.col, gridRow: position.row },
      })),
    [cells]
  );

  // Keep one tab stop even if `elements` shrinks below the stored index.
  const rovingIndex = Math.min(activeIndex, Math.max(cells.length - 1, 0));

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    const fromIndex = cellRefs.current.indexOf(target as HTMLDivElement);
    const current = fromIndex >= 0 ? fromIndex : rovingIndex;

    if (isGridNavKey(event.key)) {
      event.preventDefault();
      const next = nextGridIndex(positions, current, event.key, { ctrlKey: event.ctrlKey });
      setActiveIndex(next);
      cellRefs.current[next]?.focus();
      return;
    }

    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      // Space would otherwise scroll the page.
      event.preventDefault();
      const element = cells[current]?.element;
      if (element?.tradable && tradingEnabled) onOpen(element);
    }
  };

  let index = 0;
  return (
    <div
      role="grid"
      aria-label="Periodic table of elemental vials"
      aria-rowcount={rows.length}
      aria-colcount={18}
      data-testid="vial-grid"
      onKeyDown={handleKeyDown}
      className="grid min-w-[40rem] gap-1"
      style={{
        gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
        gridTemplateRows: 'repeat(7, auto) 0.75rem repeat(2, auto)',
      }}
    >
      {rows.map(({ row, cells }, rowIdx) => (
        <div key={row} role="row" aria-rowindex={rowIdx + 1} className="contents">
          {cells.map(({ element }) => {
            const i = index++;
            const stable = cellProps[i];
            return (
              <Vial
                key={element.number}
                ref={stable.ref}
                element={element}
                livePrice={element.tradable ? livePrice(element.symbol) : undefined}
                focused={i === rovingIndex}
                tabIndex={i === rovingIndex ? 0 : -1}
                onFocus={stable.onFocus}
                onOpen={tradingEnabled ? onOpen : undefined}
                style={stable.style}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

export interface MarketVialGridProps {
  onOpen: (element: ElementInfo) => void;
}

/** VialGrid wired to MarketProvider, with the simulated-market label (Req 2.5). */
export function MarketVialGrid({ onOpen }: MarketVialGridProps) {
  const { elements, livePrice, tradingEnabled } = useMarket();
  // Pause every vial's contents animation while the shelf is off screen (R6).
  const sceneRef = usePauseOffscreen<HTMLElement>();
  return (
    <section ref={sceneRef} aria-label="Vial shelf" className="card-glass w-full overflow-x-auto rounded-2xl p-3 sm:p-4">
      <SimulatedMarketLabel className="mb-3 block text-center" />
      <VialGrid
        elements={elements}
        livePrice={livePrice}
        onOpen={onOpen}
        tradingEnabled={tradingEnabled}
      />
    </section>
  );
}

export default VialGrid;
