'use client';
// Trade history panel: every completed trade, newest first (Req 4.4), with a
// text filter matching element name or symbol (Req 4.5).

import { useCallback, useId, useMemo, useState } from 'react';
import { useAccount } from './providers/AccountProvider';
import { useMarket } from './providers/MarketProvider';
import { filterByElement, sortDescByTimestamp, type NameLookup } from '@/lib/tradeHistory';
import { formatPurse, formatTimestamp } from '@/lib/format';
import type { TradeRecord } from '@/lib/types';

function formatQty(qty: number): string {
  return `${qty.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} kg`;
}

/** Signed crowns, e.g. "+◈ 99.50" for a sale, "−◈ 201.00" for a buy. */
function formatNet(net: number): string {
  const rounded = Math.round(net * 100) / 100;
  if (rounded > 0) return `+${formatPurse(rounded)}`;
  if (rounded < 0) return `−${formatPurse(-rounded)}`;
  return formatPurse(0);
}

function primaryName(nameOf: NameLookup, symbol: string): string {
  const names = nameOf(symbol);
  if (names === undefined) return symbol;
  if (typeof names === 'string') return names;
  return names[0] ?? symbol;
}

export interface TradeHistoryViewProps {
  records: TradeRecord[];
  /** Symbol → display name(s); the first name is shown, all are filterable. */
  nameOf: NameLookup;
}

const TH = 'px-3 py-2 text-left text-xs font-normal uppercase tracking-wide text-ash';
const TD = 'px-3 py-2 align-top';

export function TradeHistoryView({ records, nameOf }: TradeHistoryViewProps) {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const headingId = useId();

  const sorted = useMemo(() => sortDescByTimestamp(records), [records]);
  const visible = useMemo(() => filterByElement(sorted, query, nameOf), [sorted, query, nameOf]);
  const filtering = query.trim() !== '';

  return (
    <section
      aria-labelledby={headingId}
      className="w-full rounded-md border border-soot bg-crypt p-4"
      data-testid="trade-history"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={headingId} className="font-display text-lg text-candle">
          Trade History
        </h2>
        <div className="flex flex-col gap-1">
          <label htmlFor={inputId} className="text-xs uppercase tracking-wide text-ash">
            Filter by element
          </label>
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Copper or Cu"
            autoComplete="off"
            disabled={records.length === 0}
            className="rounded border border-brass bg-abyss px-2 py-1 text-parchment placeholder:text-dust disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle"
          />
        </div>
      </div>

      <p aria-live="polite" className="mt-2 text-sm text-ash" data-testid="trade-history-count">
        {records.length === 0
          ? ''
          : filtering
            ? `${visible.length} of ${records.length} ${records.length === 1 ? 'trade' : 'trades'} shown`
            : `${records.length} ${records.length === 1 ? 'trade' : 'trades'}`}
      </p>

      {records.length === 0 ? (
        <p className="mt-3 text-bone" data-testid="trade-history-empty">
          No trades yet — your ledger awaits its first entry.
        </p>
      ) : visible.length === 0 ? (
        <p className="mt-3 text-bone" data-testid="trade-history-no-matches">
          No trades match “{query.trim()}”.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-sm text-parchment">
            <caption className="sr-only">Completed trades, most recent first</caption>
            <thead className="border-b border-soot">
              <tr>
                <th scope="col" className={TH}>Time</th>
                <th scope="col" className={TH}>Element</th>
                <th scope="col" className={TH}>Action</th>
                <th scope="col" className={`${TH} text-right`}>Quantity</th>
                <th scope="col" className={`${TH} text-right`}>Price / kg</th>
                <th scope="col" className={`${TH} text-right`}>Fee</th>
                <th scope="col" className={`${TH} text-right`}>Net crowns</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id} className="border-b border-soot last:border-b-0" data-testid="trade-row">
                  <td className={`${TD} whitespace-nowrap text-bone`}>
                    <time dateTime={new Date(r.timestamp).toISOString()}>{formatTimestamp(r.timestamp)}</time>
                  </td>
                  <th scope="row" className={`${TD} text-left font-normal`}>
                    {primaryName(nameOf, r.symbol)} <span className="text-ash">({r.symbol})</span>
                  </th>
                  <td className={TD}>{r.action === 'buy' ? 'Buy' : 'Sell'}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatQty(r.qtyKg)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatPurse(r.pricePerKg)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatPurse(r.fee)}</td>
                  <td
                    className={`${TD} text-right tabular-nums ${r.netCrowns < 0 ? 'text-blood' : 'text-verdigris'}`}
                  >
                    {formatNet(r.netCrowns)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Connected panel reading trades from the account and names from market data. */
export function TradeHistory() {
  const { tradeHistory } = useAccount();
  const { elements, referencePrices } = useMarket();

  const elementNames = useMemo(
    () => Object.fromEntries(elements.map((e) => [e.symbol, e.name])),
    [elements],
  );
  const nameOf = useCallback<NameLookup>(
    (symbol) => {
      const names = [referencePrices[symbol]?.name, elementNames[symbol]].filter(
        (n): n is string => typeof n === 'string',
      );
      return names.length > 0 ? names : undefined;
    },
    [referencePrices, elementNames],
  );

  return <TradeHistoryView records={tradeHistory} nameOf={nameOf} />;
}

export default TradeHistory;
