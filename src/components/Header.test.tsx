import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { Header } from './Header';
import { Disclaimer, DISCLAIMER_TEXT } from './Disclaimer';
import { SimulatedMarketLabel } from './SimulatedMarketLabel';
import { AccountProvider } from './providers/AccountProvider';
import { SIMULATED_MARKET_LABEL } from './providers/MarketProvider';
import { STORAGE_KEY } from '@/lib/storage';

beforeEach(() => localStorage.clear());

describe('Header', () => {
  it('shows the starting purse formatted as "◈ X,XXX.XX" (Req 3.2)', async () => {
    render(
      <AccountProvider>
        <Header />
      </AccountProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId('purse-balance').textContent).toBe('◈ 10,000.00'),
    );
  });

  it('shows a hydrated purse from storage', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ purse: 1234.5, portfolio: [], tradeHistory: [] }),
    );
    render(
      <AccountProvider>
        <Header />
      </AccountProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId('purse-balance').textContent).toBe('◈ 1,234.50'),
    );
  });

  it('has Home, Portfolio and About navigation links (Req 7.5)', () => {
    render(
      <AccountProvider>
        <Header />
      </AccountProvider>,
    );
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeTruthy();
    expect(screen.getByRole('link', { name: 'About' }).getAttribute('href')).toBe('/about');
    expect(screen.getByRole('link', { name: 'Portfolio' }).getAttribute('href')).toBe(
      '/portfolio',
    );
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/');
  });

  it('renders the sound toggle slot when provided', () => {
    render(
      <AccountProvider>
        <Header soundToggle={<button type="button">Sound</button>} />
      </AccountProvider>,
    );
    expect(screen.getByTestId('sound-toggle-slot').textContent).toBe('Sound');
  });
});

describe('Disclaimer', () => {
  it('renders the exact disclaimer text in a footer (Req 7.1)', () => {
    render(<Disclaimer />);
    expect(DISCLAIMER_TEXT).toBe(
      'Alembic Exchange is an educational paper-trading simulation. Prices are approximate references only and do not constitute financial advice.',
    );
    const footer = screen.getByRole('contentinfo');
    expect(footer.textContent).toBe(DISCLAIMER_TEXT);
  });
});

describe('SimulatedMarketLabel', () => {
  it('renders the label in italic with a distinct colour (Req 7.4)', () => {
    render(<SimulatedMarketLabel className="ml-2" />);
    const label = screen.getByTestId('simulated-market-label');
    expect(label.textContent).toBe(SIMULATED_MARKET_LABEL);
    const classes = label.className.split(' ');
    expect(classes).toContain('italic');
    expect(classes).toContain('text-wisp');
    expect(classes).not.toContain('text-candle');
    expect(classes).toContain('ml-2');
  });
});
