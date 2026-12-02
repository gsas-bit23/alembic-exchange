import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PortfolioPage from '@/app/portfolio/page';
import { PortfolioTable, EMPTY_PORTFOLIO_MESSAGE, formatPercent, pnlPercent } from './PortfolioTable';
import { AccountProvider, useAccount } from './providers/AccountProvider';
import { MarketProvider, REFERENCE_PRICES } from './providers/MarketProvider';
import { loadAccount, saveAccount } from '@/lib/storage';
import { contrastRatio } from '@/lib/contrast';
import type { AccountState } from '@/lib/types';

const CU = REFERENCE_PRICES.Cu.priceUsdPerKg;
const AG = REFERENCE_PRICES.Ag.priceUsdPerKg;

function seed(state: Partial<AccountState>) {
  saveAccount({ purse: 5000, portfolio: [], tradeHistory: [], ...state });
}

function renderWith(ui: React.ReactNode, now: () => number = () => 0) {
  return render(
    <MarketProvider seed={7} now={now}>
      <AccountProvider>{ui}</AccountProvider>
    </MarketProvider>,
  );
}

function cell(symbol: string, col: string) {
  return screen.getByTestId(`holding-${symbol}`).querySelector(`[data-col="${col}"]`)!.textContent;
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.useRealTimers());

describe('PortfolioTable', () => {
  it('shows the empty state when nothing is held (Req 4.6)', () => {
    renderWith(<PortfolioTable />);
    expect(screen.getByTestId('portfolio-empty').textContent).toBe(EMPTY_PORTFOLIO_MESSAGE);
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('lists each holding with name, symbol, qty, avg cost, live price and P&L (Req 4.1)', () => {
    // Cu bought below reference (gain), Ag bought above reference (loss).
    seed({
      portfolio: [
        { symbol: 'Cu', qtyKg: 10, avgCostPerKg: CU / 2 },
        { symbol: 'Ag', qtyKg: 2, avgCostPerKg: AG * 1.25 },
      ],
    });
    renderWith(<PortfolioTable />);

    const table = screen.getByRole('table');
    expect(within(table).getByText('Holdings').tagName).toBe('CAPTION');
    expect(within(table).getAllByRole('columnheader')).toHaveLength(7);

    const cuRow = screen.getByTestId('holding-Cu');
    expect(within(cuRow).getByRole('rowheader').textContent).toBe('Copper');
    expect(cuRow.textContent).toContain('Cu');
    expect(cell('Cu', 'qty')).toBe('10.00 kg');
    expect(cell('Cu', 'live')).toBe(`◈ ${CU.toFixed(2)} / kg`);
    expect(cell('Cu', 'pnl')).toBe(`+◈ ${(CU * 5).toFixed(2)} (gain)`);
    expect(cell('Cu', 'pct')).toBe('+100.00%');

    expect(cell('Ag', 'pnl')).toMatch(/^−◈ .* \(loss\)$/);
    expect(cell('Ag', 'pct')).toBe('−20.00%');
  });

  it('shows invested, current value and total P&L in the summary row (Req 4.3)', () => {
    seed({
      portfolio: [
        { symbol: 'Cu', qtyKg: 10, avgCostPerKg: 8 },
        { symbol: 'Zn', qtyKg: 100, avgCostPerKg: 3 },
      ],
    });
    renderWith(<PortfolioTable />);
    const zn = REFERENCE_PRICES.Zn.priceUsdPerKg;
    const invested = 10 * 8 + 100 * 3;
    const current = 10 * CU + 100 * zn;
    const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    expect(screen.getByTestId('total-invested').textContent).toBe(`◈ ${fmt(invested)}`);
    expect(screen.getByTestId('total-current').textContent).toBe(`◈ ${fmt(current)}`);
    const pnl = current - invested;
    expect(screen.getByTestId('total-pnl').textContent).toBe(
      pnl >= 0 ? `+◈ ${fmt(pnl)} (gain)` : `−◈ ${fmt(-pnl)} (loss)`,
    );
  });

  it('re-renders live price and P&L when a spirit tick fires (Req 4.2)', () => {
    vi.useFakeTimers();
    let clock = 0;
    seed({ portfolio: [{ symbol: 'Cu', qtyKg: 10, avgCostPerKg: CU }] });
    renderWith(<PortfolioTable />, () => clock);
    expect(cell('Cu', 'pnl')).toBe('◈ 0.00 (even)');
    const before = cell('Cu', 'live');

    // Every symbol's first tick is due within 60 s.
    clock = 61_000;
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(cell('Cu', 'live')).not.toBe(before);
    expect(cell('Cu', 'pnl')).not.toBe('◈ 0.00 (even)');
    expect(cell('Cu', 'pct')).not.toBe('0.00%');
  });
});

describe('pnlPercent / formatPercent', () => {
  it('computes (live − avg) / avg × 100 and guards a zero cost basis', () => {
    expect(pnlPercent(15, 10)).toBe(50);
    expect(pnlPercent(5, 10)).toBe(-50);
    expect(pnlPercent(5, 0)).toBeNull();
    expect(formatPercent(null)).toEqual({ text: '—', tone: 'flat' });
    expect(formatPercent(-0.001)).toEqual({ text: '0.00%', tone: 'flat' });
    expect(formatPercent(1234.5)).toEqual({ text: '+1,234.50%', tone: 'gain' });
  });
});

function PurseProbe() {
  const { purse, portfolio } = useAccount();
  return <output data-testid="probe">{`${purse}|${portfolio.length}`}</output>;
}

describe('Portfolio page and reset flow (Req 3.9)', () => {
  beforeEach(() => {
    seed({ purse: 1234, portfolio: [{ symbol: 'Cu', qtyKg: 1, avgCostPerKg: 9 }] });
  });

  function renderPage() {
    return renderWith(
      <>
        <PortfolioPage />
        <PurseProbe />
      </>,
    );
  }

  it('renders a main landmark, h1 and a trade history slot', () => {
    renderPage();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Your Portfolio');
    expect(screen.getByTestId('trade-history-slot')).toBeTruthy();
  });

  it('Cancel and Escape keep the account and return focus to the trigger', () => {
    renderPage();
    const trigger = screen.getByRole('button', { name: 'Reset Account' });

    trigger.focus();
    fireEvent.click(trigger);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe(
      'Reset your account?',
    );
    expect(document.activeElement?.textContent).toBe('Cancel');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    expect(screen.getByTestId('probe').textContent).toBe('1234|1');
    expect(loadAccount().purse).toBe(1234);
  });

  it('traps Tab inside the dialog', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Account' }));
    const [cancel, confirm] = within(screen.getByRole('alertdialog')).getAllByRole('button');
    confirm.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(confirm);
  });

  it('Confirm restores the default account and shows the empty state', () => {
    renderPage();
    const trigger = screen.getByRole('button', { name: 'Reset Account' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Reset account' }));

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByTestId('probe').textContent).toBe('10000|0');
    expect(screen.getByTestId('portfolio-empty').textContent).toBe(EMPTY_PORTFOLIO_MESSAGE);
    expect(screen.getByTestId('reset-status').textContent).toContain('Account reset');
    expect(document.activeElement).toBe(trigger);
    expect(loadAccount()).toEqual({ purse: 10000, portfolio: [], tradeHistory: [] });
  });

  it('reset dialog colours meet AA (text on tinted button backgrounds, focus ring)', () => {
    // loss text on the elevated dialog with 15% / 25% loss tint (#361e3f, #4d2848 approx.).
    expect(contrastRatio('#fb7185', '#130f33')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#fb7185', '#361e3f')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#fb7185', '#4d2848')).toBeGreaterThanOrEqual(4.5);
    // accent focus ring on the dialog and page backgrounds.
    expect(contrastRatio('#22d3ee', '#130f33')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#22d3ee', '#060a1a')).toBeGreaterThanOrEqual(4.5);
  });
});
