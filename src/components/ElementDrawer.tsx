'use client';
// Element detail drawer (Req 5.1, 5.4–5.7, 6.8, 6.9).
// Modal dialog sliding in from the right. Stays mounted while closed so the
// slide-out transition can play and the aria-live trade announcer persists.
// Focus: captured on open (or `returnFocusRef`), trapped while open, restored
// on close. Reduced motion: `motion-reduce:transition-none` plus the global
// reduced-motion rule in globals.css zero the transition.
import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react';
import { useMarket } from './providers/MarketProvider';
import { PriceChart } from './PriceChart';
import { ConnectedTradeForm, type TradeResult } from './TradeForm';
import { SimulatedMarketLabel } from './SimulatedMarketLabel';
import { formatLivePrice, formatPurse } from '@/lib/format';
import { readableColor } from '@/lib/contrast';
import { X } from 'lucide-react';
import { useModalOpenFlag } from './motion/useModalOpenFlag';

export interface ElementDrawerProps {
  symbol: string | null;
  open: boolean;
  onClose: () => void;
  /** Element to focus on close; defaults to whatever was focused when the drawer opened. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/** Slide duration in ms (Req 5.6: 200–300ms). Kept in sync with the class below. */
export const DRAWER_TRANSITION_MS = 250;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute('inert') && el.getAttribute('aria-hidden') !== 'true',
  );
}

function formatKg(qty: number): string {
  return qty.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
}

/** Screen-reader text for a completed trade, e.g. "Bought 2.00 kg of Copper for ◈ 18.49". */
export function tradeAnnouncement(result: TradeResult, elementName: string): string {
  const verb = result.side === 'buy' ? 'Bought' : 'Sold';
  return `${verb} ${formatKg(result.qtyKg)} kg of ${elementName} for ${formatPurse(result.total)}`;
}

export function ElementDrawer({ symbol, open, onClose, returnFocusRef }: ElementDrawerProps) {
  const { elements, referencePrices, livePrice, priceHistory } = useMarket();
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [announcement, setAnnouncement] = useState({ text: '', n: 0 });

  const element = symbol ? elements.find((e) => e.symbol === symbol) : undefined;
  const ref = symbol ? referencePrices[symbol] : undefined;
  const live = symbol ? livePrice(symbol) : undefined;
  const history = symbol ? (priceHistory[symbol] ?? []) : [];

  // On open: remember the opener and move focus inside. While open: Escape
  // closes, Tab / Shift+Tab cycle within the panel, and focus that escapes is
  // pulled back. On close: remove the trap first, then restore focus.
  useEffect(() => {
    if (!open) return;
    // Capture return targets now: refs may point elsewhere by cleanup time.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const explicitTarget = returnFocusRef?.current ?? null;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      const panel = panelRef.current;
      if (!panel) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusableIn(panel);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && panel.contains(active);
      if (e.shiftKey && (active === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      const panel = panelRef.current;
      if (panel && e.target instanceof Node && !panel.contains(e.target)) {
        (focusableIn(panel)[0] ?? panel).focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn);
      const target = [explicitTarget, opener].find((el) => el?.isConnected);
      target?.focus();
    };
  }, [open, returnFocusRef]);

  const handleTrade = useCallback(
    (result: TradeResult) => {
      const name = element?.name ?? result.symbol;
      setAnnouncement((prev) => ({ text: tradeAnnouncement(result, name), n: prev.n + 1 }));
    },
    [element],
  );

  const chartColor = ref ? readableColor(ref.vialColor, 'var(--color-accent)') : undefined;
  const visible = open && symbol !== null;
  // Pause the shelf's animations behind the blurred backdrop (R6).
  useModalOpenFlag(visible);

  return (
    <>
      {/* Persistent live region: mounted even while closed so announcements are read (Req 6.9). */}
      <div aria-live="polite" aria-atomic="true" role="status" className="sr-only" data-testid="trade-announcer">
        <span key={announcement.n}>{announcement.text}</span>
      </div>

      <div
        data-testid="drawer-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-ink/70 backdrop-blur-sm transition-opacity duration-[250ms] ease-out motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        aria-hidden={visible ? undefined : true}
        inert={!visible}
        tabIndex={-1}
        data-testid="element-drawer"
        data-open={visible ? 'true' : 'false'}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-4 overflow-y-auto border-l border-line-strong bg-surface p-6 text-fg shadow-[-30px_0_80px_-20px_rgb(192_132_252/0.25)] transition-[transform,visibility] duration-[250ms] ease-out motion-reduce:transition-none ${
          visible ? 'visible translate-x-0' : 'invisible translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={headingId} className="font-display text-2xl font-semibold tracking-tight text-fg">
            {element ? (
              <>
                {element.name} <span className="font-mono text-lg text-accent">({element.symbol})</span>
              </>
            ) : (
              'Element details'
            )}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={element ? `Close ${element.name} details` : 'Close details'}
            className="grid size-9 shrink-0 place-items-center rounded-full border border-line-strong bg-elevated text-muted transition-colors duration-200 hover:border-accent/60 hover:text-fg motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <X aria-hidden="true" size={16} />
          </button>
        </div>

        {element && (
          <>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl border border-line bg-elevated/60 p-3 text-sm">
              <dt className="text-faint">Atomic number</dt>
              <dd data-testid="drawer-number" className="font-mono">{element.number}</dd>
              <dt className="text-faint">Group / Period</dt>
              <dd data-testid="drawer-group-period">
                Group {element.group} · Period {element.period}
              </dd>
            </dl>

            <p data-testid="drawer-uses" className="text-sm leading-relaxed text-muted">
              {element.uses}
            </p>

            {ref ? (
              <section aria-label="Prices" className="border-gradient flex flex-col gap-2 rounded-xl p-4">
                <p className="text-sm">
                  <span className="text-faint">Reference_Price: </span>
                  <span data-testid="drawer-reference-price" className="font-mono">{formatLivePrice(ref.priceUsdPerKg)}</span>
                </p>
                <p data-testid="drawer-reference-source" className="text-xs text-faint">
                  {ref.name} · Source: {ref.source} · as of {ref.asOf}
                </p>
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="text-faint">Live_Price: </span>
                  <span data-testid="drawer-live-price" className="font-mono text-lg font-semibold text-accent">
                    {live !== undefined ? formatLivePrice(live) : '—'}
                  </span>
                  <SimulatedMarketLabel />
                </p>
              </section>
            ) : (
              <p className="text-sm italic text-faint">
                This vial is corked{element.corkReason ? `: ${element.corkReason}` : ''}.
              </p>
            )}

            {ref && symbol && (
              <>
                <PriceChart history={history} symbol={symbol} name={element.name} vialColor={chartColor} />
                <ConnectedTradeForm symbol={symbol} onTrade={handleTrade} />
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}

export default ElementDrawer;
