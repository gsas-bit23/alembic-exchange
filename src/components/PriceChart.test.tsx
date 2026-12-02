import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PriceChart } from './PriceChart';

function history(n: number, start = 100) {
  return Array.from({ length: n }, (_, i) => ({ t: 1_000 * i, price: start + (i % 3) }));
}

describe('PriceChart', () => {
  it('renders an accessible SVG with title, desc and axis labels', () => {
    const { container } = render(<PriceChart history={history(5)} symbol="Au" name="Gold" />);
    const svg = screen.getByRole('img');
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('viewBox')).toBeTruthy();

    const title = container.querySelector('title');
    const desc = container.querySelector('desc');
    expect(title?.textContent).toContain('Gold');
    const labelledBy = svg.getAttribute('aria-labelledby')?.split(' ') ?? [];
    expect(labelledBy).toContain(title?.id);
    expect(labelledBy).toContain(desc?.id);

    const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    expect(texts).toContain('Time (session)');
    expect(texts).toContain('◈ / kg');
    expect(texts).toContain('◈ 102.00');
    expect(texts).toContain('◈ 100.00');
    expect(texts).toContain('0:04');
  });

  it('draws a polyline with one vertex per data point and no NaN', () => {
    const { container } = render(<PriceChart history={history(12)} symbol="Cu" />);
    const line = container.querySelector('[data-testid="price-line"]');
    const pts = line?.getAttribute('points') ?? '';
    expect(pts.split(' ')).toHaveLength(12);
    expect(pts).not.toMatch(/NaN|Infinity/);
  });

  it('renders a single point as a dot with no NaN attributes', () => {
    const { container } = render(<PriceChart history={[{ t: 0, price: 9.8 }]} symbol="Li" />);
    expect(container.querySelector('[data-testid="price-line"]')).toBeNull();
    const dot = container.querySelector('[data-testid="price-dot"] circle');
    expect(dot).not.toBeNull();
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it('handles a flat series and empty history without NaN', () => {
    const flat = [0, 1, 2].map((i) => ({ t: i * 1000, price: 5 }));
    const { container, unmount } = render(<PriceChart history={flat} symbol="Zn" />);
    expect(container.querySelector('[data-testid="price-line"]')?.getAttribute('points')?.split(' ')).toHaveLength(3);
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    unmount();

    const empty = render(<PriceChart history={[]} symbol="Zn" />);
    expect(empty.container.querySelector('desc')?.textContent).toMatch(/No price data/);
    expect(empty.container.innerHTML).not.toMatch(/NaN|Infinity/);
  });
});
