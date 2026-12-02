// Automated accessibility audit (Req 6.8, 6.9, 6.10) with axe-core.
// Renders each page inside the real app shell (Header, Disclaimer, providers)
// and asserts no axe violations. `color-contrast` is disabled because jsdom
// does no layout/painting; contrast is covered by src/a11y.contrast.test.ts.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Home from '@/app/page';
import ExchangePage from '@/app/exchange/page';
import NotFound from '@/app/not-found';
import PortfolioPage from '@/app/portfolio/page';
import AboutPage from '@/app/about/page';
import { Header } from '@/components/Header';
import { SoundToggle } from '@/components/SoundToggle';
import { Disclaimer } from '@/components/Disclaimer';
import { StorageWarningBanner } from '@/components/StorageWarningBanner';
import { AccountProvider } from '@/components/providers/AccountProvider';
import { MarketProvider } from '@/components/providers/MarketProvider';
import { saveAccount } from '@/lib/storage';

function Shell({ children }: { children: ReactNode }) {
  return (
    <MarketProvider seed={7} now={() => 0}>
      <AccountProvider>
        <Header soundToggle={<SoundToggle />} />
        <StorageWarningBanner />
        <div className="flex-1">{children}</div>
        <Disclaimer />
      </AccountProvider>
    </MarketProvider>
  );
}

async function violations(): Promise<string[]> {
  const result = await axe.run(document.body, {
    rules: { 'color-contrast': { enabled: false } },
    resultTypes: ['violations'],
  });
  return result.violations.map(
    (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

function seedHoldings() {
  saveAccount({
    purse: 9000,
    portfolio: [
      { symbol: 'Cu', qtyKg: 10, avgCostPerKg: 9 },
      { symbol: 'Au', qtyKg: 0.01, avgCostPerKg: 85000 },
    ],
    tradeHistory: [
      { id: 't1', timestamp: 1, symbol: 'Cu', action: 'buy', qtyKg: 10, pricePerKg: 9, fee: 0.45, netCrowns: -90.45 },
      { id: 't2', timestamp: 2, symbol: 'Au', action: 'buy', qtyKg: 0.01, pricePerKg: 85000, fee: 4.25, netCrowns: -854.25 },
    ],
  });
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('axe audit (Req 6.8–6.10)', () => {
  it('landing page has no violations', async () => {
    render(<Shell><Home /></Shell>);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Alembic Exchange');
    // Wait for the code-split below-fold sections so they are audited too.
    await screen.findByRole('heading', { name: 'Frequently asked' });
    await screen.findByRole('list', { name: 'Sample of tradable vials' });
    expect(await violations()).toEqual([]);
  });

  it('exchange page after mount has no violations', async () => {
    render(<Shell><ExchangePage /></Shell>);
    expect(screen.getByRole('grid')).toBeTruthy();
    expect(await violations()).toEqual([]);
  });

  it('exchange page with the element drawer open has no violations', async () => {
    const { container } = render(<Shell><ExchangePage /></Shell>);
    const cu = container.querySelector<HTMLElement>('[data-symbol="Cu"]')!;
    cu.focus();
    fireEvent.keyDown(cu, { key: 'Enter' });
    expect(screen.getByRole('dialog').getAttribute('aria-modal')).toBe('true');
    expect(await violations()).toEqual([]);
  });

  it('portfolio page with holdings and trade history has no violations', async () => {
    seedHoldings();
    render(<Shell><PortfolioPage /></Shell>);
    await act(async () => {});
    expect(screen.getByTestId('holding-Cu')).toBeTruthy();
    expect(screen.getAllByTestId('trade-row')).toHaveLength(2);
    expect(await violations()).toEqual([]);
  });

  it('portfolio page with the reset dialog open has no violations', async () => {
    seedHoldings();
    render(<Shell><PortfolioPage /></Shell>);
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: 'Reset Account' }));
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(await violations()).toEqual([]);
  });

  it('completes a buy using only the keyboard (Req 6.9, 6.10)', async () => {
    const user = userEvent.setup();
    render(<Shell><ExchangePage /></Shell>);
    // Tab past the header controls into the grid's single tab stop (H).
    for (let i = 0; i < 15 && document.activeElement?.getAttribute('role') !== 'gridcell'; i++) {
      await user.tab();
    }
    expect(document.activeElement?.getAttribute('data-symbol')).toBe('H');
    // H (row 1) → K (row 4, col 1) → Cu (row 4, col 11).
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await user.keyboard('{ArrowRight>10/}');
    const cu = document.activeElement as HTMLElement;
    expect(cu.getAttribute('data-symbol')).toBe('Cu');
    await user.keyboard('{Enter}');
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
    const qty = screen.getByLabelText('Quantity (kg)');
    for (let i = 0; i < 10 && document.activeElement !== qty; i++) await user.tab();
    expect(document.activeElement).toBe(qty);
    await user.keyboard('1{Enter}');
    expect(screen.getByTestId('trade-announcer').textContent).toMatch(/^Bought 1\.00 kg of Copper for ◈ /);
    await user.keyboard('{Escape}');
    expect(screen.getByTestId('element-drawer').getAttribute('data-open')).toBe('false');
    expect(document.activeElement).toBe(cu);
  });

  it('about page has no violations', async () => {
    render(<Shell><AboutPage /></Shell>);
    expect(await violations()).toEqual([]);
  });

  it('404 page has no violations', async () => {
    render(<Shell><NotFound /></Shell>);
    expect(await violations()).toEqual([]);
  });
});
