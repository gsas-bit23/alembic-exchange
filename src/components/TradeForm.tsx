'use client';

// TradeForm — buy/sell an element by weight with a live fee preview.
//
// `TradeForm` is presentational: it receives price, purse and holding as
// props and reports orders through `onTrade`. `ConnectedTradeForm` wires it
// to MarketProvider + AccountProvider and executes at the live price read at
// confirm time (prices move on spirit ticks).
//
// Requirements: 3.3, 3.4, 3.5, 3.6, 3.7, 5.3

import { useId, useState, type FormEvent } from 'react';
import { FEE_RATE, validateBuy, validateSell } from '@/lib/ledger';
import { formatPurse } from '@/lib/format';
import type { AccountState, LedgerError, LedgerErrorKind } from '@/lib/types';
import { useAccount } from './providers/AccountProvider';
import { useMarket } from './providers/MarketProvider';

export type TradeSide = 'buy' | 'sell';

export interface TradeOrder {
  side: TradeSide;
  qtyKg: number;
}

/** Summary of a completed trade, for announcements (aria-live) by the caller. */
export interface TradeResult {
  side: TradeSide;
  symbol: string;
  qtyKg: number;
  pricePerKg: number;
  fee: number;
  /** Crowns paid (buy) or received (sell), fee included. */
  total: number;
}

export interface TradePreview {
  subtotal: number;
  fee: number;
  /** Buy: subtotal + fee (cost). Sell: subtotal − fee (proceeds). */
  total: number;
}

export const BLOCK_MESSAGES: Record<LedgerErrorKind, string> = {
  InsufficientCrowns: 'Insufficient gold crowns',
  InsufficientHoldings: 'Insufficient holdings',
};
export const INVALID_QTY_MESSAGE = 'Enter a quantity greater than 0 kg';
export const TRADING_DISABLED_MESSAGE = 'Trading is unavailable while prices cannot be loaded';

/** Fee preview using the ledger's fee rate (fee = qty × price × 0.005). */
export function previewTrade(side: TradeSide, qtyKg: number, pricePerKg: number): TradePreview {
  const subtotal = qtyKg * pricePerKg;
  const fee = subtotal * FEE_RATE;
  return { subtotal, fee, total: side === 'buy' ? subtotal + fee : subtotal - fee };
}

/** Parses the kg input; returns null unless it is a finite number > 0. */
export function parseQty(raw: string): number | null {
  if (raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Runs the ledger validation against the props-level view of the account. */
function blockingError(
  side: TradeSide,
  symbol: string,
  qtyKg: number,
  pricePerKg: number,
  purse: number,
  holding: number,
): LedgerError | null {
  const account: AccountState = {
    purse,
    portfolio: holding > 0 ? [{ symbol, qtyKg: holding, avgCostPerKg: 0 }] : [],
    tradeHistory: [],
  };
  return side === 'buy'
    ? validateBuy(account, symbol, qtyKg, pricePerKg)
    : validateSell(account, symbol, qtyKg);
}

export interface TradeFormProps {
  symbol: string;
  /** Current live price per kg; undefined disables trading. */
  price: number | undefined;
  purse: number;
  /** Kg of `symbol` currently held. */
  holding: number;
  /** False when price data is unavailable (Req 2.7). */
  tradingEnabled?: boolean;
  /** Executes the order. Return a LedgerError if it was rejected, null on success. */
  onTrade: (order: TradeOrder) => LedgerError | null;
}

export function TradeForm({
  symbol,
  price,
  purse,
  holding,
  tradingEnabled = true,
  onTrade,
}: TradeFormProps) {
  const [side, setSide] = useState<TradeSide>('buy');
  const [rawQty, setRawQty] = useState('');
  const [rejection, setRejection] = useState<string | null>(null);
  const id = useId();
  const qtyId = `${id}-qty`;
  const reasonId = `${id}-reason`;

  const qtyKg = parseQty(rawQty);
  const canPrice = tradingEnabled && price !== undefined && Number.isFinite(price);
  const preview = canPrice && qtyKg !== null ? previewTrade(side, qtyKg, price) : null;

  let reason: string | null = null;
  if (!canPrice) {
    reason = TRADING_DISABLED_MESSAGE;
  } else if (qtyKg === null) {
    reason = rawQty.trim() === '' ? null : INVALID_QTY_MESSAGE;
  } else {
    const err = blockingError(side, symbol, qtyKg, price, purse, holding);
    if (err) reason = BLOCK_MESSAGES[err.kind];
  }
  const message = reason ?? rejection;
  const disabled = !canPrice || qtyKg === null || reason !== null;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (disabled || qtyKg === null) return;
    const err = onTrade({ side, qtyKg });
    if (err) {
      setRejection(BLOCK_MESSAGES[err.kind]);
      return;
    }
    setRejection(null);
    setRawQty('');
  }

  const sideButton = (value: TradeSide, label: string) => (
    <label
      className={`flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-center font-display text-sm font-semibold transition-colors duration-200 motion-reduce:transition-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
        side === value
          ? value === 'buy'
            ? 'bg-raised text-gain ring-1 ring-gain/40'
            : 'bg-raised text-loss ring-1 ring-loss/40'
          : 'text-faint hover:text-muted'
      }`}
    >
      <input
        type="radio"
        name={`${id}-side`}
        value={value}
        checked={side === value}
        onChange={() => {
          setSide(value);
          setRejection(null);
        }}
        className="sr-only"
      />
      {label}
    </label>
  );

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label={`Trade ${symbol}`}
      className="flex flex-col gap-4 rounded-xl border border-line bg-elevated/70 p-4 text-fg"
    >
      <fieldset className="flex gap-1 rounded-xl border border-line bg-ink/60 p-1">
        <legend className="sr-only">Order type</legend>
        {sideButton('buy', 'Buy')}
        {sideButton('sell', 'Sell')}
      </fieldset>

      <div className="flex flex-col gap-1">
        <label htmlFor={qtyId} className="text-sm text-muted">
          Quantity (kg)
        </label>
        <input
          id={qtyId}
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          value={rawQty}
          onChange={(e) => {
            setRawQty(e.target.value);
            setRejection(null);
          }}
          disabled={!canPrice}
          aria-invalid={reason === INVALID_QTY_MESSAGE || undefined}
          aria-describedby={message ? reasonId : undefined}
          className="rounded-lg border border-line-strong bg-ink px-3 py-2 font-mono text-fg placeholder:text-faint focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-accent disabled:cursor-not-allowed"
          placeholder="0.00"
        />
        <p className="text-xs text-faint">
          You hold <span data-testid="trade-holding">{holding} kg</span> · Purse{' '}
          <span data-testid="trade-purse">{formatPurse(purse)}</span>
        </p>
      </div>

      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm" aria-label="Order preview">
        <dt className="text-faint">Subtotal</dt>
        <dd data-testid="trade-subtotal" className="text-right font-mono text-muted">
          {formatPurse(preview?.subtotal ?? 0)}
        </dd>
        <dt className="text-faint">Fee ({(FEE_RATE * 100).toFixed(1)}%)</dt>
        <dd data-testid="trade-fee" className="text-right font-mono text-muted">
          {formatPurse(preview?.fee ?? 0)}
        </dd>
        <dt className="font-semibold text-muted">{side === 'buy' ? 'Total cost' : 'Net proceeds'}</dt>
        <dd data-testid="trade-total" className="text-right font-mono font-semibold text-accent">
          {formatPurse(preview?.total ?? 0)}
        </dd>
      </dl>

      {message && (
        <p id={reasonId} data-testid="trade-reason" className="text-sm text-loss">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled}
        aria-describedby={message ? reasonId : undefined}
        className="rounded-xl bg-accent px-3 py-2.5 font-display font-semibold text-on-accent shadow-accent transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent-bright active:translate-y-0 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-raised disabled:text-faint disabled:shadow-none"
      >
        {side === 'buy' ? `Confirm buy of ${symbol}` : `Confirm sell of ${symbol}`}
      </button>
    </form>
  );
}

export interface ConnectedTradeFormProps {
  symbol: string;
  /** Called after a successful trade, e.g. to announce it via aria-live. */
  onTrade?: (result: TradeResult) => void;
}

/** TradeForm wired to MarketProvider (live price) and AccountProvider (ledger). */
export function ConnectedTradeForm({ symbol, onTrade }: ConnectedTradeFormProps) {
  const { livePrice, tradingEnabled } = useMarket();
  const { purse, portfolio, buy, sell } = useAccount();
  const holding = portfolio.find((p) => p.symbol === symbol)?.qtyKg ?? 0;

  function execute({ side, qtyKg }: TradeOrder): LedgerError | null {
    // Read the live price at confirm time, not when the preview rendered.
    const pricePerKg = livePrice(symbol);
    if (pricePerKg === undefined) return null;
    const err = side === 'buy' ? buy(symbol, qtyKg, pricePerKg) : sell(symbol, qtyKg, pricePerKg);
    if (err) return err;
    const { fee, total } = previewTrade(side, qtyKg, pricePerKg);
    onTrade?.({ side, symbol, qtyKg, pricePerKg, fee, total });
    return null;
  }

  return (
    <TradeForm
      symbol={symbol}
      price={livePrice(symbol)}
      purse={purse}
      holding={holding}
      tradingEnabled={tradingEnabled}
      onTrade={execute}
    />
  );
}

export default TradeForm;
