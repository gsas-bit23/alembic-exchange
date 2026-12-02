import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SKELETON_CELLS, VialGridSkeleton } from './VialGridSkeleton';

describe('VialGridSkeleton', () => {
  it('has 118 unique cells within the 18-column layout', () => {
    expect(SKELETON_CELLS).toHaveLength(118);
    const keys = new Set(SKELETON_CELLS.map((c) => `${c.row}-${c.col}`));
    expect(keys.size).toBe(118);
    for (const { col, row } of SKELETON_CELLS) {
      expect(col).toBeGreaterThanOrEqual(1);
      expect(col).toBeLessThanOrEqual(18);
      expect(row).not.toBe(8); // spacer row
    }
  });

  it('renders a busy status region with placeholder cells', () => {
    const { container } = render(<VialGridSkeleton />);
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.textContent).toMatch(/loading the vial shelf/i);
    expect(container.querySelectorAll('[data-skeleton-cell]')).toHaveLength(118);
  });

  it('server-renders to static HTML with reduced-motion support', () => {
    const html = renderToStaticMarkup(<VialGridSkeleton />);
    expect(html.match(/data-skeleton-cell/g)).toHaveLength(118);
    expect(html).toContain('motion-reduce:animate-none');
  });
});
