// Feature: alembic-exchange, Property 13: Tooltip content equals cork reason
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import fc from 'fast-check';
import { afterEach, describe, expect, it } from 'vitest';
import { Vial } from '../Vial';
import elementsData from '@/data/elements.json';
import type { ElementInfo } from '@/lib/types';

const elements = elementsData as ElementInfo[];
const corkedElements = elements.filter((e) => !e.tradable);

afterEach(cleanup);

function corked(overrides: Partial<ElementInfo>): ElementInfo {
  return {
    number: 1,
    symbol: 'H',
    name: 'Hydrogen',
    group: 1,
    period: 1,
    uses: '',
    tradable: false,
    corkReason: 'no market',
    vialColor: '#c8e8f8',
    ...overrides,
  };
}

/** Renders a corked vial and returns its cell and the tooltip it describes. */
function renderCorked(element: ElementInfo) {
  const { container } = render(<Vial element={element} tabIndex={0} />);
  const cell = container.querySelector<HTMLElement>('[role="gridcell"]')!;
  const describedBy = cell.getAttribute('aria-describedby');
  expect(describedBy).toBeTruthy();
  const tooltip = container.querySelector<HTMLElement>('[role="tooltip"]')!;
  expect(tooltip).not.toBeNull();
  expect(tooltip.id).toBe(describedBy);
  return { cell, tooltip };
}

describe('Vial corked tooltip', () => {
  /**
   * Property 13: Tooltip content equals cork reason.
   * **Validates: Requirements 1.4**
   */
  it('Property 13: hover/focus tooltip contains the exact corkReason', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 40 }),
        fc.string({ minLength: 1, maxLength: 200 }),
        (name, corkReason) => {
          try {
            const { cell, tooltip } = renderCorked(corked({ name, corkReason }));
            expect(cell.dataset.vialState).toBe('corked');
            expect(tooltip.hidden).toBe(true);

            fireEvent.mouseEnter(cell);
            expect(tooltip.hidden).toBe(false);
            expect(tooltip.textContent).toContain(corkReason);
            expect(tooltip.textContent).toBe(`${name} is corked: ${corkReason}`);

            fireEvent.mouseLeave(cell);
            expect(tooltip.hidden).toBe(true);

            fireEvent.focus(cell);
            expect(tooltip.hidden).toBe(false);
            expect(tooltip.textContent).toContain(corkReason);
          } finally {
            cleanup();
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('includes a corked element in the data set', () => {
    expect(corkedElements.length).toBeGreaterThan(0);
  });

  it.each(corkedElements.map((e) => [e.symbol, e] as const))(
    '%s shows its corkReason from elements.json on hover and focus',
    (_symbol, element) => {
      expect(element.corkReason?.length).toBeGreaterThan(0);
      const { cell, tooltip } = renderCorked(element);
      expect(cell.dataset.symbol).toBe(element.symbol);
      expect(cell.querySelector('[data-cork]')).not.toBeNull();

      fireEvent.mouseEnter(cell);
      expect(tooltip.hidden).toBe(false);
      expect(tooltip.textContent).toContain(element.corkReason!);

      fireEvent.mouseLeave(cell);
      fireEvent.focus(cell);
      expect(tooltip.hidden).toBe(false);
      expect(tooltip.textContent).toContain(element.corkReason!);
    },
  );

  it('Escape hides the tooltip without moving focus, and it returns on re-focus', () => {
    const { cell, tooltip } = renderCorked(corked({ corkReason: 'radioactive and scarce' }));
    act(() => cell.focus());
    expect(tooltip.hidden).toBe(false);
    fireEvent.keyDown(cell, { key: 'Escape' });
    expect(tooltip.hidden).toBe(true);
    expect(document.activeElement).toBe(cell);
    fireEvent.blur(cell);
    fireEvent.focus(cell);
    expect(tooltip.hidden).toBe(false);
  });

  it('tradable vials render no tooltip', () => {
    const { container } = render(
      <Vial element={corked({ tradable: true, corkReason: undefined })} livePrice={1} />,
    );
    const cell = container.querySelector<HTMLElement>('[role="gridcell"]')!;
    fireEvent.mouseEnter(cell);
    expect(container.querySelector('[role="tooltip"]')).toBeNull();
    expect(cell.getAttribute('aria-describedby')).toBeNull();
  });
});

/** Words of a string, lower-cased, punctuation dropped (as axe's label-in-name check does). */
const tokens = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}.\s]/gu, ' ').split(/\s+/).filter(Boolean);
const containsInOrder = (name: string[], visible: string[]) =>
  name.some((_, i) => visible.every((v, j) => name[i + j] === v));

describe('Vial accessible name (WCAG 2.5.3 label-in-name)', () => {
  it.each([1, 29, 79, 92, 118])('element %i: visible text appears contiguously in the name', (n) => {
    const element = (elementsData as unknown as ElementInfo[]).find((e) => e.number === n)!;
    const { container } = render(<Vial element={element} livePrice={element.tradable ? 1234.5 : undefined} />);
    const cell = container.querySelector<HTMLElement>('[role="gridcell"]')!;
    // Visible text exactly as axe reads it: the cell's text content without the
    // hidden tooltip, runs joined only by the whitespace actually in the DOM.
    const clone = cell.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[role="tooltip"]').forEach((t) => t.remove());
    const visible = clone.textContent!;
    expect(containsInOrder(tokens(cell.getAttribute('aria-label')!), tokens(visible))).toBe(true);
  });
});
