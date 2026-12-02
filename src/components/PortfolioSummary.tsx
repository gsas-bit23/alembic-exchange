'use client';
// Compact home-page summary: purse, holdings count, current portfolio value
// and total unrealised P&L (Req 4.1, 4.2), with a link to the full portfolio.
import Link from 'next/link';
import { useAccount } from './providers/AccountProvider';
import { useMarket } from './providers/MarketProvider';
import { portfolioValue, unrealisedPnl } from '@/lib/ledger';
import { formatPurse } from '@/lib/format';

/** Signed P&L text, e.g. "+◈ 12.50 (gain)"; never colour-only (Req 6). */
export function formatPnl(pnl: number): { text: string; tone: 'gain' | 'loss' | 'flat' } {
  // Treat values that round to 0.00 as flat to avoid "-◈ 0.00".
  const rounded = Math.round(pnl * 100) / 100;
  if (rounded > 0) return { text: `+${formatPurse(rounded)} (gain)`, tone: 'gain' };
  if (rounded < 0) return { text: `−${formatPurse(-rounded)} (loss)`, tone: 'loss' };
  return { text: `${formatPurse(0)} (even)`, tone: 'flat' };
}

const TONE_CLASS = {
  gain: 'text-gain',
  loss: 'text-loss',
  flat: 'text-muted',
} as const;

export function PortfolioSummary() {
  const { purse, portfolio } = useAccount();
  const { livePrice } = useMarket();

  const prices: Record<string, number> = {};
  let totalPnl = 0;
  for (const item of portfolio) {
    const price = livePrice(item.symbol);
    if (price === undefined) continue;
    prices[item.symbol] = price;
    totalPnl += unrealisedPnl(item, price);
  }
  const value = portfolioValue(portfolio, prices);
  const pnl = formatPnl(totalPnl);

  return (
    <section
      aria-labelledby="portfolio-summary-heading"
      className="card-glass w-full rounded-2xl p-5"
      data-testid="portfolio-summary"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="portfolio-summary-heading" className="font-display text-lg font-semibold text-fg">
          Your Satchel
        </h2>
        <Link
          href="/portfolio"
          className="rounded text-sm font-medium text-accent underline-offset-4 hover:text-accent-bright hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          View portfolio &amp; trade history
        </Link>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-line bg-elevated/60 p-3 transition-colors duration-200 hover:border-line-strong motion-reduce:transition-none">
          <dt className="text-xs font-medium uppercase tracking-wider text-faint">Purse</dt>
          <dd className="mt-1 font-mono text-fg" data-testid="summary-purse">
            {formatPurse(purse)}
          </dd>
        </div>
        <div className="rounded-xl border border-line bg-elevated/60 p-3 transition-colors duration-200 hover:border-line-strong motion-reduce:transition-none">
          <dt className="text-xs font-medium uppercase tracking-wider text-faint">Holdings</dt>
          <dd className="mt-1 font-mono text-fg" data-testid="summary-holdings">
            {portfolio.length} {portfolio.length === 1 ? 'vial' : 'vials'}
          </dd>
        </div>
        <div className="rounded-xl border border-line bg-elevated/60 p-3 transition-colors duration-200 hover:border-line-strong motion-reduce:transition-none">
          <dt className="text-xs font-medium uppercase tracking-wider text-faint">Portfolio value</dt>
          <dd className="mt-1 font-mono text-fg" data-testid="summary-value">
            {formatPurse(value)}
          </dd>
        </div>
        <div className="rounded-xl border border-line bg-elevated/60 p-3 transition-colors duration-200 hover:border-line-strong motion-reduce:transition-none">
          <dt className="text-xs font-medium uppercase tracking-wider text-faint">Unrealised P&amp;L</dt>
          <dd
            className={`mt-1 font-mono ${TONE_CLASS[pnl.tone]}`}
            data-testid="summary-pnl"
            data-tone={pnl.tone}
          >
            {pnl.text}
          </dd>
        </div>
      </dl>
    </section>
  );
}

export default PortfolioSummary;
