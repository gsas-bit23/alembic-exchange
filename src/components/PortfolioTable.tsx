'use client';
// Full holdings table for the portfolio page (Req 4.1, 4.2, 4.3, 4.6).
// Live prices come from MarketProvider, so every spirit tick re-renders the
// P&L cells. A holding whose symbol has no live price (e.g. a vial corked
// after purchase) shows "—" and is left out of the summary totals.
import { useAccount } from './providers/AccountProvider';
import { useMarket } from './providers/MarketProvider';
import { formatPnl } from './PortfolioSummary';
import { MiniVial } from './MiniVial';
import { usePauseOffscreen } from './motion/usePauseOffscreen';
import { unrealisedPnl } from '@/lib/ledger';
import { formatLivePrice, formatPurse } from '@/lib/format';

export const EMPTY_PORTFOLIO_MESSAGE =
  'Your alembic is empty — start trading to fill your vials.';

const TONE_CLASS = {
  gain: 'text-gain',
  loss: 'text-loss',
  flat: 'text-muted',
} as const;

type Tone = keyof typeof TONE_CLASS;

function formatKg(qty: number): string {
  return `${qty.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} kg`;
}

/** (live − avg) / avg × 100; null when the cost basis is 0 (undefined %). */
export function pnlPercent(livePrice: number, avgCostPerKg: number): number | null {
  if (!(avgCostPerKg > 0)) return null;
  return ((livePrice - avgCostPerKg) / avgCostPerKg) * 100;
}

/** Signed percentage text, e.g. "+12.50%"; values rounding to 0.00 are flat. */
export function formatPercent(pct: number | null): { text: string; tone: Tone } {
  if (pct === null || !Number.isFinite(pct)) return { text: '—', tone: 'flat' };
  const rounded = Math.round(pct * 100) / 100;
  const body = Math.abs(rounded).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (rounded > 0) return { text: `+${body}%`, tone: 'gain' };
  if (rounded < 0) return { text: `−${body}%`, tone: 'loss' };
  return { text: `${body}%`, tone: 'flat' };
}

const TH = 'px-4 py-3 text-xs font-medium uppercase tracking-wider text-faint';
const TD = 'px-4 py-3 tabular-nums';

export function PortfolioTable() {
  const { portfolio, hydrated } = useAccount();
  const { livePrice, elements, referencePrices } = useMarket();
  // Pause the thumbnails' contents animations while the table is off screen.
  const sceneRef = usePauseOffscreen<HTMLDivElement>();

  if (!hydrated) {
    return (
      <p className="text-muted" data-testid="portfolio-loading">
        Unstopping your vials…
      </p>
    );
  }

  if (portfolio.length === 0) {
    return (
      <p
        className="card-glass rounded-2xl p-10 text-center font-display text-lg text-muted"
        data-testid="portfolio-empty"
      >
        {EMPTY_PORTFOLIO_MESSAGE}
      </p>
    );
  }

  let invested = 0;
  let current = 0;
  const rows = portfolio.map((item) => {
    const info = elements.find((e) => e.symbol === item.symbol);
    const number = info?.number ?? 0;
    const name =
      info?.name ??
      referencePrices[item.symbol]?.name ??
      item.symbol;
    const price = livePrice(item.symbol);
    let pnl: number | null = null;
    if (price !== undefined) {
      invested += item.qtyKg * item.avgCostPerKg;
      current += item.qtyKg * price;
      pnl = unrealisedPnl(item, price);
    }
    return { item, name, number, price, pnl };
  });
  const total = formatPnl(current - invested);

  return (
    <div ref={sceneRef} className="card-glass overflow-x-auto rounded-2xl">
      <table className="w-full min-w-[44rem] text-left font-mono text-sm text-fg">
        <caption className="px-4 pt-4 pb-1 text-left font-display text-lg font-semibold text-fg">
          Holdings
        </caption>
        <thead className="border-b border-line">
          <tr>
            <th scope="col" className={TH}>Element</th>
            <th scope="col" className={TH}>Symbol</th>
            <th scope="col" className={`${TH} text-right`}>Quantity</th>
            <th scope="col" className={`${TH} text-right`}>Avg cost</th>
            <th scope="col" className={`${TH} text-right`}>Live price</th>
            <th scope="col" className={`${TH} text-right`}>Unrealised P&amp;L</th>
            <th scope="col" className={`${TH} text-right`}>P&amp;L %</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ item, name, number, price, pnl }) => {
            const pnlText = pnl === null ? { text: '—', tone: 'flat' as Tone } : formatPnl(pnl);
            const pct = formatPercent(
              price === undefined ? null : pnlPercent(price, item.avgCostPerKg),
            );
            return (
              <tr
                key={item.symbol}
                className="group border-b border-line/60 transition-colors duration-200 last:border-b-0 hover:bg-raised/40 motion-reduce:transition-none"
                data-testid={`holding-${item.symbol}`}
              >
                <th scope="row" className={`${TD} font-display font-medium`}>
                  <span className="inline-flex items-center gap-2.5">
                    <MiniVial symbol={item.symbol} number={number} />
                    {name}
                  </span>
                </th>
                <td className={`${TD} font-mono text-accent`}>{item.symbol}</td>
                <td className={`${TD} text-right`} data-col="qty">
                  {formatKg(item.qtyKg)}
                </td>
                <td className={`${TD} text-right`} data-col="avg">
                  {formatLivePrice(item.avgCostPerKg)}
                </td>
                <td className={`${TD} text-right`} data-col="live">
                  {price === undefined ? '—' : formatLivePrice(price)}
                </td>
                <td
                  className={`${TD} text-right ${TONE_CLASS[pnlText.tone]}`}
                  data-col="pnl"
                  data-tone={pnlText.tone}
                >
                  {pnlText.text}
                </td>
                <td
                  className={`${TD} text-right ${TONE_CLASS[pct.tone]}`}
                  data-col="pct"
                  data-tone={pct.tone}
                >
                  {pct.text}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="border-t border-line-strong bg-elevated/50">
          <tr data-testid="portfolio-summary-row">
            <th scope="row" colSpan={3} className={`${TD} text-left font-display font-semibold text-fg`}>
              Total
            </th>
            <td colSpan={2} className={`${TD} text-right`}>
              <span className="block text-xs uppercase tracking-wide text-faint">Invested</span>
              <span data-testid="total-invested">{formatPurse(invested)}</span>
            </td>
            <td className={`${TD} text-right`}>
              <span className="block text-xs uppercase tracking-wide text-faint">Current value</span>
              <span data-testid="total-current">{formatPurse(current)}</span>
            </td>
            <td className={`${TD} text-right ${TONE_CLASS[total.tone]}`} data-tone={total.tone}>
              <span className="block text-xs uppercase tracking-wide text-faint">Total P&amp;L</span>
              <span data-testid="total-pnl">{total.text}</span>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default PortfolioTable;
