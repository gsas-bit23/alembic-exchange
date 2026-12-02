'use client';
// Error state shown when prices.json fails to load (Req 2.7). Trading UI is
// disabled via MarketProvider's `tradingEnabled`; this component explains why
// and offers a retry (page reload, since price data is bundled).
import { FlaskConicalOff } from 'lucide-react';
import { useMarket } from './providers/MarketProvider';

export interface PricesErrorStateProps {
  message: string;
  /** Retry handler. Defaults to reloading the page. */
  onRetry?: () => void;
}

export function PricesErrorState({ message, onRetry }: PricesErrorStateProps) {
  const retry = onRetry ?? (() => window.location.reload());
  return (
    <div
      role="alert"
      className="card-glass mx-auto my-8 max-w-xl rounded-2xl border-loss/50 px-6 py-5 text-fg"
    >
      <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-fg">
        <FlaskConicalOff aria-hidden="true" size={20} className="text-loss" />
        The vials have gone dark
      </h2>
      <p className="mb-2">{message}</p>
      <p className="mb-4 text-sm text-muted">
        Check your connection and reload the page to try again.
      </p>
      <button
        type="button"
        onClick={retry}
        className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-bright focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Reload prices
      </button>
    </div>
  );
}

/** Connected variant: renders the error state only when MarketProvider reports one. */
export function MarketPricesError({ onRetry }: { onRetry?: () => void }) {
  const { pricesError } = useMarket();
  if (pricesError === null) return null;
  return <PricesErrorState message={pricesError} onRetry={onRetry} />;
}

export default PricesErrorState;
