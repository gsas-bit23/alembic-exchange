'use client';

// A single periodic-table cell rendered as a glass vial (Req 1.2–1.5).
// Tradable: the element's real substance (VialContents: gold shimmer, copper
// swirl, lithium fizz …, sloshing on hover), spectral flicker glow (an
// opacity-only ::after layer, see `vial-glow` in globals.css), live
// price, hover lift. Corked: dimmed glass, sealed stopper, no liquid, tooltip with the cork reason
// on hover or focus. Keyboard roving focus (arrow keys, Home/End, Enter/Space)
// is owned by VialGrid; this component only accepts `tabIndex`, `ref` and `onFocus`.

import { memo, useId, useState, type CSSProperties, type KeyboardEvent, type Ref } from 'react';
import type { ElementInfo } from '@/lib/types';
import { formatLivePrice } from '@/lib/format';
import { appearanceFor } from '@/lib/vialAppearance';
import { VialContents } from './VialContents';

export interface VialProps {
  element: ElementInfo;
  /** Current Live_Price in gold crowns / kg; undefined when unavailable. */
  livePrice?: number;
  /** True when this cell is the grid's roving-focus target. */
  focused?: boolean;
  /** Called when a tradable vial is activated. Omit to disable opening. */
  onOpen?: (element: ElementInfo) => void;
  /** Roving tabindex supplied by VialGrid (0 for the active cell, -1 otherwise). */
  tabIndex?: number;
  ref?: Ref<HTMLDivElement>;
  onFocus?: () => void;
  /** CSS grid placement supplied by VialGrid. */
  style?: CSSProperties;
}

function VialImpl({
  element,
  livePrice,
  focused = false,
  onOpen,
  tabIndex = -1,
  ref,
  onFocus,
  style,
}: VialProps) {
  const tooltipId = useId();
  const [hovered, setHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const tradable = element.tradable;
  const appearance = tradable ? appearanceFor(element.symbol) : undefined;
  const priceText = livePrice === undefined ? '◈ — / kg' : formatLivePrice(livePrice);
  const openable = tradable && onOpen !== undefined;
  const showTooltip = !tradable && (hovered || hasFocus) && !dismissed;
  const corkReason = element.corkReason ?? 'trading unavailable';

  // Visible text reads number → symbol → price, so the name carries it in that
  // order (WCAG 2.5.3 label-in-name), after the element name.
  const label = tradable
    ? `${element.name}, atomic number ${element.number}, ${element.symbol}, ${priceText}`
    : `${element.name}, atomic number ${element.number}, ${element.symbol}, corked`;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Tooltip must be dismissible without moving focus (WCAG 1.4.13).
    if (event.key === 'Escape' && showTooltip) setDismissed(true);
  };

  return (
    <div
      ref={ref}
      role="gridcell"
      tabIndex={tabIndex}
      aria-label={label}
      aria-describedby={tradable ? undefined : tooltipId}
      aria-disabled={tradable && !openable ? true : undefined}
      data-symbol={element.symbol}
      data-vial-state={tradable ? 'tradable' : 'corked'}
      data-focused={focused ? '' : undefined}
      style={{ ...style, '--vial-glow': `${element.vialColor}99` } as CSSProperties}
      className={[
        // Corked cells centre the symbol and pin the number absolutely, so they
        // need no spacer element (slimmer DOM for the 79 corked vials).
        'group relative flex aspect-[3/4] min-w-0 select-none flex-col items-center',
        tradable ? 'justify-between' : 'justify-center',
        'rounded-b-xl rounded-t-md border px-0.5 pb-0.5 pt-1 font-sans leading-none',
        'transition-[transform,border-color] duration-200 ease-out motion-reduce:transition-none',
        // Tailwind v4: outline-none sets --tw-outline-style:none, which outline-2
        // inherits, so outline-solid is required for the 2px ring to render (Req 6.7).
        'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        tradable
          ? 'vial-tradable vial-glow border-line-strong bg-glass motion-reduce:glow-static'
          : 'vial-corked border-line/70 bg-surface/60',
        openable
          ? 'cursor-pointer hover:-translate-y-0.5 hover:border-accent/70 focus-visible:-translate-y-0.5'
          : 'cursor-default',
      ].join(' ')}
      onClick={openable ? () => onOpen(element) : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setDismissed(false);
      }}
      onFocus={() => {
        setHasFocus(true);
        onFocus?.();
      }}
      onBlur={() => {
        setHasFocus(false);
        setDismissed(false);
      }}
      onKeyDown={handleKeyDown}
    >
      {tradable ? (
        appearance ? (
          <VialContents appearance={appearance} seed={element.number} size="cell" className="rounded-b-xl" />
        ) : (
          <span
            aria-hidden="true"
            data-liquid=""
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 overflow-hidden rounded-b-xl opacity-70"
            style={{ backgroundColor: element.vialColor }}
          />
        )
      ) : (
        <span
          aria-hidden="true"
          data-cork=""
          className="vial-cork absolute -top-1 left-1/2 h-1.5 w-1/3 -translate-x-1/2 rounded-sm border border-line bg-line-strong"
        />
      )}

      <span
        aria-hidden="true"
        className={[
          'pl-0.5 text-[0.55rem]',
          // Tradable: chip keeps ≥ 4.5:1 over bright liquid (src/a11y.contrast.test.ts).
          tradable
            ? 'relative self-start rounded bg-ink/80 pr-0.5 font-mono text-muted'
            : 'absolute top-1 left-0.5 font-mono text-faint',
        ].join(' ')}
      >
        {element.number}
      </span>
      {/* Whitespace text nodes keep the visible runs separate ("1 H", not
          "1H") for label-in-name checks; flex layout ignores them. */}{' '}
      <span
        aria-hidden="true"
        className={[
          'relative rounded px-0.5 font-display text-sm tracking-tight sm:text-base',
          tradable ? 'bg-ink/70 font-semibold text-fg' : 'text-faint',
        ].join(' ')}
      >
        {element.symbol}
      </span>{' '}
      {tradable && (
        <span
          aria-hidden="true"
          data-live-price=""
          className="relative max-w-full truncate rounded bg-ink/80 px-0.5 font-mono text-[0.5rem] tabular-nums text-accent"
        >
          {priceText}
        </span>
      )}

      {!tradable && (
        <span
          id={tooltipId}
          role="tooltip"
          hidden={!showTooltip}
          className="absolute bottom-full left-1/2 z-20 mb-1 w-40 -translate-x-1/2 rounded-lg border border-line-strong bg-ink p-2 text-center text-xs leading-snug text-muted shadow-lg"
        >
          {element.name} is corked: {corkReason}
        </span>
      )}
    </div>
  );
}

/**
 * Memoised (R6): VialGrid passes stable callbacks and styles, so a market
 * tick re-renders only the vials whose live price changed.
 */
export const Vial = memo(VialImpl);

export default Vial;
