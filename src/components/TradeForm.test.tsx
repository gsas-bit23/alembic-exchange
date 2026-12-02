import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import fc from 'fast-check';
import {
  ConnectedTradeForm,
  TradeForm,
  previewTrade,
  type TradeResult,
} from './TradeForm';
import { AccountProvider, useAccount } from './providers/AccountProvider';
import { MarketProvider, useMarket } from './providers/MarketProvider';
import { FEE_RATE } from '@/lib/ledger';
import { STORAGE_KEY } from '@/lib/storage';

const qtyInput = () => screen.getByLabelText('Quantity (kg)') as HTMLInputElement;
const confirm = () => screen.getByRole('button', { name: /confirm/i }) as HTMLButtonElement;
const text = (id: string) => screen.getByTestId(id).textContent;
const setQty = (v: string) => fireEvent.change(qtyInput(), { target: { value: v } });
const chooseSell = () => fireEvent.click(screen.getByRole('radio', { name: 'Sell' }));

beforeEach(() => localStorage.clear());

describe('previewTrade', () => {
  it('fee is qty × price × 0.005; buy adds it, sell subtracts it', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.001, max: 1e4, noNaN: true }),
        fc.double({ min: 0.01, max: 2e5, noNaN: true }),
        (q, p) => {
          const buy = previewTrade('buy', q, p);
          const sell = previewTrade('sell', q, p);
          expect(buy.fee).toBeCloseTo(q * p * FEE_RATE, 6);
          expect(buy.total).toBeCloseTo(q * p * (1 + FEE_RATE), 6);
          expect(sell.total).toBeCloseTo(q * p * (1 - FEE_RATE), 6);
        },
      ),
    );
  });
});

describe('TradeForm (presentational)', () => {
  it('shows a live fee preview before confirming (Req 3.5)', () => {
    render(<TradeForm symbol="Cu" price={100} purse={10_000} holding={0} onTrade={() => null} />);
    setQty('2');
    expect(text('trade-subtotal')).toBe('◈ 200.00');
    expect(text('trade-fee')).toBe('◈ 1.00');
    expect(text('trade-total')).toBe('◈ 201.00');
    chooseSell();
    expect(text('trade-total')).toBe('◈ 199.00');
  });

  it('disables confirm for empty, zero and negative quantities', () => {
    render(<TradeForm symbol="Cu" price={100} purse={10_000} holding={5} onTrade={() => null} />);
    expect(confirm().disabled).toBe(true);
    setQty('0');
    expect(confirm().disabled).toBe(true);
    setQty('-1');
    expect(confirm().disabled).toBe(true);
    setQty('1');
    expect(confirm().disabled).toBe(false);
  });

  it('shows "Insufficient gold crowns" when total incl. fee exceeds purse (Req 3.6)', () => {
    // 1 kg × 100 = 100 + 0.50 fee > 100.40 purse
    render(<TradeForm symbol="Cu" price={100} purse={100.4} holding={0} onTrade={() => null} />);
    setQty('1');
    expect(confirm().disabled).toBe(true);
    expect(text('trade-reason')).toBe('Insufficient gold crowns');
  });

  it('shows "Insufficient holdings" when selling more than held (Req 3.7)', () => {
    render(<TradeForm symbol="Cu" price={100} purse={10_000} holding={1.5} onTrade={() => null} />);
    chooseSell();
    setQty('2');
    expect(confirm().disabled).toBe(true);
    expect(text('trade-reason')).toBe('Insufficient holdings');
    setQty('1.5');
    expect(confirm().disabled).toBe(false);
  });

  it('disables trading when prices are unavailable', () => {
    render(
      <TradeForm
        symbol="Cu"
        price={100}
        purse={10_000}
        holding={0}
        tradingEnabled={false}
        onTrade={() => null}
      />,
    );
    expect(confirm().disabled).toBe(true);
    expect(qtyInput().disabled).toBe(true);
  });

  it('submits the order and resets the quantity on success', () => {
    const onTrade = vi.fn(() => null);
    render(<TradeForm symbol="Cu" price={100} purse={10_000} holding={0} onTrade={onTrade} />);
    setQty('3');
    fireEvent.click(confirm());
    expect(onTrade).toHaveBeenCalledWith({ side: 'buy', qtyKg: 3 });
    expect(qtyInput().value).toBe('');
  });
});

describe('ConnectedTradeForm', () => {
  function Probe() {
    const { purse, portfolio } = useAccount();
    const { livePrice } = useMarket();
    return (
      <>
        <span data-testid="purse">{purse}</span>
        <span data-testid="held">{portfolio.find((p) => p.symbol === 'Cu')?.qtyKg ?? 0}</span>
        <span data-testid="price">{livePrice('Cu')}</span>
      </>
    );
  }

  const renderConnected = (onTrade: (r: TradeResult) => void) =>
    render(
      <MarketProvider seed={1} now={() => 0}>
        <AccountProvider>
          <ConnectedTradeForm symbol="Cu" onTrade={onTrade} />
          <Probe />
        </AccountProvider>
      </MarketProvider>,
    );

  it('executes buy then sell through AccountProvider at the live price (Req 3.3, 3.4)', async () => {
    const results: TradeResult[] = [];
    renderConnected((r) => results.push(r));
    const price = Number(text('price'));

    setQty('10');
    act(() => fireEvent.click(confirm()));
    await waitFor(() => expect(Number(text('held'))).toBe(10));
    expect(Number(text('purse'))).toBeCloseTo(10_000 - 10 * price * (1 + FEE_RATE), 6);
    expect(results[0]).toMatchObject({ side: 'buy', symbol: 'Cu', qtyKg: 10, pricePerKg: price });

    chooseSell();
    setQty('4');
    act(() => fireEvent.click(confirm()));
    await waitFor(() => expect(Number(text('held'))).toBe(6));
    expect(Number(text('purse'))).toBeCloseTo(
      10_000 - 10 * price * (1 + FEE_RATE) + 4 * price * (1 - FEE_RATE),
      6,
    );
    expect(results[1]).toMatchObject({ side: 'sell', qtyKg: 4 });
    expect(results[1].fee).toBeCloseTo(4 * price * FEE_RATE, 6);

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(stored.portfolio[0].qtyKg).toBe(6);
  });
});
