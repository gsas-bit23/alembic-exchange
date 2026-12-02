import { fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import ExchangePage from '@/app/exchange/page';
import { ExchangeClient } from './ExchangeClient';
import { formatPnl } from './PortfolioSummary';
import { AccountProvider } from './providers/AccountProvider';
import { MarketProvider } from './providers/MarketProvider';
import { contrastRatio } from '@/lib/contrast';

beforeEach(() => localStorage.clear());

function renderExchange() {
  return render(
    <MarketProvider seed={1} now={() => 0}>
      <AccountProvider>
        <ExchangePage />
      </AccountProvider>
    </MarketProvider>,
  );
}

describe('Exchange page', () => {
  it('renders a main landmark, h1 and the 118-cell vial grid (Req 1.1)', () => {
    renderExchange();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Alembic Exchange');
    const grid = screen.getByRole('grid');
    expect(within(grid).getAllByRole('gridcell')).toHaveLength(118);
  });

  it('opens the element drawer when a tradable vial is clicked and closes on Escape (Req 5.3)', () => {
    const { container } = renderExchange();
    const drawer = screen.getByTestId('element-drawer');
    expect(drawer.getAttribute('data-open')).toBe('false');
    const cu = container.querySelector<HTMLElement>('[data-symbol="Cu"]')!;
    cu.focus();
    fireEvent.click(cu);
    expect(drawer.getAttribute('data-open')).toBe('true');
    const dialog = screen.getByRole('dialog');
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toContain('Copper');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(drawer.getAttribute('data-open')).toBe('false');
    expect(document.activeElement).toBe(cu);
  });

  it('opens the drawer from the keyboard with Enter', () => {
    const { container } = renderExchange();
    const cu = container.querySelector<HTMLElement>('[data-symbol="Cu"]')!;
    cu.focus();
    fireEvent.keyDown(cu, { key: 'Enter' });
    expect(screen.getByTestId('element-drawer').getAttribute('data-open')).toBe('true');
  });

  it('shows the portfolio summary with the starting purse and a link to /portfolio', () => {
    renderExchange();
    const summary = screen.getByTestId('portfolio-summary');
    expect(screen.getByTestId('summary-purse').textContent).toBe('◈ 10,000.00');
    expect(screen.getByTestId('summary-holdings').textContent).toBe('0 vials');
    expect(screen.getByTestId('summary-value').textContent).toBe('◈ 0.00');
    expect(screen.getByTestId('summary-pnl').textContent).toBe('◈ 0.00 (even)');
    expect(within(summary).getByRole('link').getAttribute('href')).toBe('/portfolio');
  });

  it('server-renders the static skeleton before hydration (Req 10.4)', () => {
    const html = renderToString(
      <MarketProvider seed={1} now={() => 0}>
        <AccountProvider>
          <ExchangeClient />
        </AccountProvider>
      </MarketProvider>,
    );
    expect(html).toContain('data-testid="vial-grid-skeleton"');
    expect(html).not.toContain('role="grid"');
  });
});

describe('formatPnl', () => {
  it('labels gains, losses and flat values with sign and text, not colour only', () => {
    expect(formatPnl(12.5)).toEqual({ text: '+◈ 12.50 (gain)', tone: 'gain' });
    expect(formatPnl(-3.456)).toEqual({ text: '−◈ 3.46 (loss)', tone: 'loss' });
    expect(formatPnl(-0.001)).toEqual({ text: '◈ 0.00 (even)', tone: 'flat' });
  });

  it('P&L and focus colours meet AA against the summary card background', () => {
    // gain, loss, muted, faint, accent on the elevated stat tiles.
    for (const fg of ['#34d399', '#fb7185', '#b9b2dc', '#8f88bd', '#22d3ee']) {
      expect(contrastRatio(fg, '#130f33')).toBeGreaterThanOrEqual(4.5);
    }
  });
});
