import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MarketPricesError, PricesErrorState } from './PricesErrorState';
import { MarketProvider, useMarket } from './providers/MarketProvider';
import { PRICES_LOAD_ERROR_MESSAGE } from '@/lib/pricesData';
import { MAX_TICK_DELAY_MS } from '@/lib/marketEngine';

function Probe() {
  const { tradingEnabled, pricesError, livePrice, referencePrices } = useMarket();
  return (
    <div>
      <span data-testid="trading">{String(tradingEnabled)}</span>
      <span data-testid="error">{pricesError ?? 'none'}</span>
      <span data-testid="au">{String(livePrice('Au'))}</span>
      <span data-testid="ref-count">{Object.keys(referencePrices).length}</span>
    </div>
  );
}

describe('prices load error path', () => {
  afterEach(() => vi.useRealTimers());

  it('disables trading and shows the error when price data is invalid', () => {
    vi.useFakeTimers();
    render(
      <MarketProvider seed={1} pricesSource={{ broken: true }}>
        <Probe />
        <MarketPricesError onRetry={() => {}} />
      </MarketProvider>
    );
    expect(screen.getByTestId('trading').textContent).toBe('false');
    expect(screen.getByTestId('error').textContent).toBe(PRICES_LOAD_ERROR_MESSAGE);
    expect(screen.getByTestId('au').textContent).toBe('undefined');
    expect(screen.getByTestId('ref-count').textContent).toBe('0');
    expect(screen.getByRole('alert').textContent).toContain(PRICES_LOAD_ERROR_MESSAGE);
    expect(screen.getByRole('button', { name: /reload prices/i })).toBeTruthy();
    // No ticking happens without price data.
    expect(() => act(() => vi.advanceTimersByTime(MAX_TICK_DELAY_MS * 2))).not.toThrow();
  });

  it('enables trading and renders no error with bundled prices', () => {
    render(
      <MarketProvider seed={1}>
        <Probe />
        <MarketPricesError />
      </MarketProvider>
    );
    expect(screen.getByTestId('trading').textContent).toBe('true');
    expect(screen.getByTestId('error').textContent).toBe('none');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('retry button is keyboard operable', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    render(<PricesErrorState message="Prices unavailable" onRetry={onRetry} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /reload prices/i }));
    await user.keyboard('{Enter}');
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
