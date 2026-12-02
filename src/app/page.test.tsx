// Landing page (redesign Req R2) and shared motion primitives (R3).
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Home from './page';
import NotFound from './not-found';
import { AccountProvider } from '@/components/providers/AccountProvider';
import { MarketProvider } from '@/components/providers/MarketProvider';
import { CountUp } from '@/components/motion/CountUp';
import { LANDING_FACTS, TILE_BAND } from '@/components/landing/landingData';
import pricesData from '@/data/prices.json';

/** Renders the landing page and waits for the code-split below-fold sections. */
async function renderHome() {
  const view = render(
    <MarketProvider seed={3} now={() => 0}>
      <AccountProvider>
        <Home />
      </AccountProvider>
    </MarketProvider>,
  );
  await screen.findByRole('heading', { name: 'Frequently asked' });
  await screen.findByRole('heading', { name: /is waiting\./ });
  await screen.findByRole('list', { name: 'Sample of tradable vials' });
  return view;
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('landing page', () => {
  it('introduces Alembic Exchange in the hero with primary and secondary CTAs', async () => {
    await renderHome();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toContain('Alembic Exchange');
    expect(h1.textContent).toContain('periodic table');
    const hero = screen.getByRole('region', { name: /Alembic Exchange/ });
    const ctas = within(hero).getAllByRole('link');
    expect(ctas.map((a) => a.getAttribute('href'))).toEqual(['/exchange', '#how-it-works']);
  });

  it('renders every landing section in order', async () => {
    await renderHome();
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'How it works',
      'Everything an alchemist-trader needs',
      'A shelf that never sleeps',
      'Frequently asked',
      expect.stringContaining('is waiting.'),
    ]);
    expect(document.getElementById('how-it-works')).not.toBeNull();
  });

  it('stats strip reports facts derived from the bundled data', async () => {
    await renderHome();
    const stats = screen.getByRole('region', { name: 'Market at a glance' });
    expect(LANDING_FACTS.elementCount).toBe(118);
    expect(LANDING_FACTS.tradableCount).toBe(pricesData.length);
    // The sr-only copy always holds the final value, whatever the animation is doing.
    expect(stats.textContent).toContain('118');
    expect(stats.textContent).toContain(String(pricesData.length));
    expect(stats.textContent).toContain('◈ 10,000');
    expect(stats.textContent).toContain('0.5%');
  });

  it('shows live prices in the exchange preview, labelled as simulated', async () => {
    await renderHome();
    const preview = screen.getByRole('list', { name: 'Sample of tradable vials' });
    expect(within(preview).getAllByRole('listitem').length).toBeGreaterThanOrEqual(8);
    expect(preview.textContent).toMatch(/◈ [\d,]+\.\d\d \/ kg/);
    expect(screen.getAllByTestId('simulated-market-label').length).toBeGreaterThan(0);
  });

  it('flicker-in tile band lists every tradable element', () => {
    expect(TILE_BAND).toHaveLength(pricesData.length);
    const numbers = TILE_BAND.map((t) => t.number);
    expect([...numbers].sort((a, b) => a - b)).toEqual(numbers);
  });

  it('FAQ items are disclosure buttons that expand and collapse', async () => {
    await renderHome();
    const buttons = screen
      .getAllByRole('button')
      .filter((b) => b.hasAttribute('aria-controls'));
    expect(buttons.length).toBeGreaterThanOrEqual(5);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('true');
    const second = buttons[1];
    expect(second.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(second);
    expect(second.getAttribute('aria-expanded')).toBe('true');
    const panel = document.getElementById(second.getAttribute('aria-controls')!);
    expect(panel?.textContent).toMatch(/USGS/);
  });

  it('decorative backdrops are hidden from assistive tech', async () => {
    await renderHome();
    for (const el of screen.getAllByTestId('spectral-backdrop')) {
      expect(el.getAttribute('aria-hidden')).toBe('true');
    }
  });
});

describe('CountUp', () => {
  it('exposes the final formatted value to screen readers', () => {
    render(<CountUp value={10000} format={(n) => `◈ ${Math.round(n).toLocaleString('en-US')}`} />);
    expect(screen.getByText('◈ 10,000', { selector: '.sr-only' })).toBeTruthy();
    expect(screen.getByTestId('count-up-visual').getAttribute('aria-hidden')).toBe('true');
  });
});

describe('404 page', () => {
  it('explains the missing page and links back to the exchange and home', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/evaporated/);
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/exchange', '/']);
  });
});
