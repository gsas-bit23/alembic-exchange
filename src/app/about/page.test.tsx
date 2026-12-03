import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import pricesData from '@/data/prices.json';
import { summarizeSources } from '@/lib/credits';
import type { PriceRecord } from '@/lib/types';
import AboutPage, { metadata } from './page';

const WB_TEXT = 'World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0';

describe('About / Credits page (Req 7.2, 7.3, 7.5)', () => {
  it('renders a main landmark with an h1', () => {
    render(<AboutPage />);
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/About/);
    expect(metadata.title).toBeTruthy();
  });

  it('shows the exact World Bank attribution text and links', () => {
    render(<AboutPage />);
    expect(screen.getByTestId('world-bank-attribution').textContent).toBe(WB_TEXT);
    const wb = screen.getByRole('link', { name: /World Bank commodity markets/ });
    expect(wb.getAttribute('href')).toBe('https://www.worldbank.org/en/research/commodity-markets');
    const cc = screen.getByRole('link', { name: /Creative Commons Attribution 4\.0/ });
    expect(cc.getAttribute('href')).toBe('https://creativecommons.org/licenses/by/4.0/');
  });

  it('credits USGS as public domain with a link', () => {
    render(<AboutPage />);
    const main = screen.getByRole('main');
    expect(main.textContent).toMatch(/public domain/i);
    expect(main.textContent).toMatch(/no attribution is legally required/i);
    const usgs = screen.getByRole('link', { name: /USGS Mineral Commodity Summaries/ });
    expect(usgs.getAttribute('href')).toBe(
      'https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries',
    );
  });

  it('credits the EIA as public domain with a link', () => {
    render(<AboutPage />);
    const main = screen.getByRole('main');
    expect(main.textContent).toMatch(/U\.S\. Energy Information Administration/);
    const eia = screen.getByRole('link', { name: /EIA Uranium Marketing Annual Report/ });
    expect(eia.getAttribute('href')).toBe('https://www.eia.gov/uranium/marketing/');
  });

  it('opens no external link in a new tab without noopener', () => {
    render(<AboutPage />);
    for (const a of screen.getAllByRole('link')) {
      if (a.getAttribute('target') === '_blank') {
        expect(a.getAttribute('rel')).toMatch(/noopener/);
      }
    }
  });

  it('no longer shows the colour-contrast table (moved to README.md)', () => {
    render(<AboutPage />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('heading', { name: /colour contrast/i })).toBeNull();
  });
});

describe('credits helpers', () => {
  it('summarizes every price record under its source with the latest as-of', () => {
    const records = pricesData as PriceRecord[];
    const summaries = summarizeSources(records);
    expect(summaries.reduce((n, s) => n + s.count, 0)).toBe(records.length);
    for (const s of summaries) {
      const dates = records.filter((r) => r.source === s.source).map((r) => r.asOf).sort();
      expect(s.latestAsOf).toBe(dates.at(-1) ?? null);
    }
  });

});
