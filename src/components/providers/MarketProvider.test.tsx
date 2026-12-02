import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MarketProvider, REFERENCE_PRICES, useMarket } from './MarketProvider';
import { MAX_TICK_DELAY_MS } from '@/lib/marketEngine';

function Probe() {
  const { livePrice, multipliers, priceHistory, paused, referencePrices } = useMarket();
  return (
    <div>
      <span data-testid="au">{livePrice('Au')}</span>
      <span data-testid="au-m">{multipliers.Au}</span>
      <span data-testid="au-h">{priceHistory.Au?.length ?? 0}</span>
      <span data-testid="corked">{String(livePrice('He'))}</span>
      <span data-testid="paused">{String(paused)}</span>
      <span data-testid="ref-au">{referencePrices.Au.priceUsdPerKg}</span>
    </div>
  );
}

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('MarketProvider', () => {
  let clock = 0;
  beforeEach(() => {
    vi.useFakeTimers();
    clock = 0;
    setVisibility('visible');
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const renderMarket = () =>
    render(
      <MarketProvider seed={7} now={() => clock}>
        <Probe />
      </MarketProvider>
    );

  const advance = (ms: number) => {
    act(() => {
      for (let i = 0; i < ms / 1000; i++) {
        clock += 1000;
        vi.advanceTimersByTime(1000);
      }
    });
  };

  it('starts at reference price and keeps reference data frozen', () => {
    renderMarket();
    const ref = REFERENCE_PRICES.Au.priceUsdPerKg;
    expect(Number(screen.getByTestId('au').textContent)).toBe(ref);
    expect(screen.getByTestId('corked').textContent).toBe('undefined');
    expect(Object.isFrozen(REFERENCE_PRICES.Au)).toBe(true);
  });

  it('ticks within 60s and live price = reference × multiplier', () => {
    renderMarket();
    advance(MAX_TICK_DELAY_MS);
    expect(Number(screen.getByTestId('au-h').textContent)).toBe(2);
    const m = Number(screen.getByTestId('au-m').textContent);
    expect(m).not.toBe(1);
    expect(Number(screen.getByTestId('au').textContent)).toBe(REFERENCE_PRICES.Au.priceUsdPerKg * m);
  });

  it('pauses while the document is hidden', () => {
    renderMarket();
    act(() => setVisibility('hidden'));
    expect(screen.getByTestId('paused').textContent).toBe('true');
    advance(MAX_TICK_DELAY_MS * 2);
    expect(Number(screen.getByTestId('au-h').textContent)).toBe(1);
    act(() => setVisibility('visible'));
    expect(screen.getByTestId('paused').textContent).toBe('false');
    advance(1000);
    expect(Number(screen.getByTestId('au-h').textContent)).toBe(2);
  });

  it('does not persist market state to localStorage', () => {
    localStorage.clear();
    renderMarket();
    advance(MAX_TICK_DELAY_MS);
    expect(localStorage.length).toBe(0);
  });
});
