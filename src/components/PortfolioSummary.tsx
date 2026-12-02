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
  gain: 'text-verdigris',
  loss: 'text-blood',
  flat: 'text-bone',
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
      className="mx-auto w-full max-w-6xl rounded-md border border-soot bg-crypt p-4"
      data-testid="portfolio-summary"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="portfolio-summary-heading" className="font-display text-lg text-candle">
          Your Satchel
        </h2>
        <Link
          href="/portfolio"
          className="text-sm text-parchment underline underline-offset-4 hover:text-candle focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle"
        >
          View portfolio &amp; trade history
        </Link>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <dt className="text-xs uppercase tracking-wide text-ash">Purse</dt>
          <dd className="font-display text-parchment" data-testid="summary-purse">
            {formatPurse(purse)}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-ash">Holdings</dt>
          <dd className="font-display text-parchment" data-testid="summary-holdings">
            {portfolio.length} {portfolio.length === 1 ? 'vial' : 'vials'}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-ash">Portfolio value</dt>
          <dd className="font-display text-parchment" data-testid="summary-value">
            {formatPurse(value)}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-ash">Unrealised P&amp;L</dt>
          <dd
            className={`font-display ${TONE_CLASS[pnl.tone]}`}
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
