import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ usePathname: () => '/exchange/' }));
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

  it('has Home, Exchange, Portfolio and About navigation links (Req 7.5)', () => {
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
    expect(screen.getByRole('link', { name: 'Exchange' }).getAttribute('href')).toBe('/exchange');
  });

  it('marks the current route with aria-current and starts unscrolled (Req R3.6)', () => {
    const { container } = render(
      <AccountProvider>
        <Header />
      </AccountProvider>,
    );
    expect(screen.getByRole('link', { name: 'Exchange' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBeNull();
    const header = container.querySelector('header')!;
    expect(header.getAttribute('data-scrolled')).toBe('false');
    expect(header.className).toContain('sticky');
    expect(header.className).toContain('glass-blur');
    // Condensing uses transform only (R6): no layout-triggering padding transition.
    expect(header.innerHTML).not.toMatch(/transition-\[padding\]/);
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
    expect(footer.contains(screen.getByTestId('disclaimer'))).toBe(true);
    expect(screen.getByTestId('disclaimer').textContent).toBe(DISCLAIMER_TEXT);
  });

  it('links the author on X from the footer', () => {
    render(<Disclaimer />);
    const link = screen.getByRole('link', { name: '@Android_user00 on X' });
    expect(link.getAttribute('href')).toBe('https://x.com/Android_user00');
  });
});

describe('SimulatedMarketLabel', () => {
  it('renders the label in italic with a distinct colour (Req 7.4)', () => {
    render(<SimulatedMarketLabel className="ml-2" />);
    const label = screen.getByTestId('simulated-market-label');
    expect(label.textContent).toBe(SIMULATED_MARKET_LABEL);
    const classes = label.className.split(' ');
    expect(classes).toContain('italic');
    expect(classes).toContain('text-spirit');
    expect(classes).not.toContain('text-accent');
    expect(classes).toContain('ml-2');
  });
});
