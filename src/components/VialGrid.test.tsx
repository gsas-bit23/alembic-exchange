import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import elementsData from '@/data/elements.json';
import type { ElementInfo } from '@/lib/types';
import { buildGridRows, gridPosition, nextGridIndex, type GridPosition } from '@/lib/gridLayout';
import { SKELETON_CELLS } from './VialGridSkeleton';
import { VialGrid } from './VialGrid';
import { Vial } from './Vial';

const ELEMENTS = elementsData as unknown as ElementInfo[];
const byNumber = (n: number) => ELEMENTS.find((e) => e.number === n)!;
const livePrice = (symbol: string) => (symbol === 'Au' ? 85500 : symbol === 'Cu' ? 9.2 : 1);

describe('gridLayout', () => {
  it('places all 118 elements in unique positions matching the skeleton layout', () => {
    const keys = ELEMENTS.map((e) => {
      const { row, col } = gridPosition(e);
      return `${row}-${col}`;
    });
    expect(new Set(keys).size).toBe(118);
    const skeleton = new Set(SKELETON_CELLS.map((c) => `${c.row}-${c.col}`));
    expect(keys.every((k) => skeleton.has(k))).toBe(true);
  });

  it('puts Ce–Lu and Th–Lr in the f-block rows and La/Ac in group 3', () => {
    expect(gridPosition(byNumber(58))).toEqual({ row: 9, col: 4 });
    expect(gridPosition(byNumber(71))).toEqual({ row: 9, col: 17 });
    expect(gridPosition(byNumber(103))).toEqual({ row: 10, col: 17 });
    expect(gridPosition(byNumber(57))).toEqual({ row: 6, col: 3 });
    expect(buildGridRows(ELEMENTS).map((r) => r.row)).toEqual([1, 2, 3, 4, 5, 6, 7, 9, 10]);
  });
});

describe('nextGridIndex', () => {
  const cells = buildGridRows(ELEMENTS).flatMap((r) => r.cells);
  const positions: GridPosition[] = cells.map((c) => c.position);
  const at = (symbol: string) => cells.findIndex((c) => c.element.symbol === symbol);
  const sym = (i: number) => cells[i].element.symbol;
  const move = (from: string, key: Parameters<typeof nextGridIndex>[2], ctrlKey = false) =>
    sym(nextGridIndex(positions, at(from), key, { ctrlKey }));

  it('moves left/right in reading order across gaps and rows, clamped at the ends', () => {
    expect(move('H', 'ArrowRight')).toBe('He');
    expect(move('He', 'ArrowRight')).toBe('Li');
    expect(move('Li', 'ArrowLeft')).toBe('He');
    expect(move('Be', 'ArrowRight')).toBe('B');
    expect(move('H', 'ArrowLeft')).toBe('H');
    expect(move('Lr', 'ArrowRight')).toBe('Lr');
  });

  it('moves up/down to the same column, or the nearest one, skipping the spacer row', () => {
    expect(move('H', 'ArrowDown')).toBe('Li');
    expect(move('Fe', 'ArrowUp')).toBe('Al'); // row 3 has no col 8: Al (col 13) is nearer than Mg (col 2)
    expect(move('Fe', 'ArrowDown')).toBe('Ru');
    expect(move('B', 'ArrowUp')).toBe('He');
    expect(move('Ra', 'ArrowDown')).toBe('Ce'); // row 7 → row 9, col 2 → nearest col 4
    expect(move('Ce', 'ArrowUp')).toBe('Rf');
    expect(move('Ce', 'ArrowDown')).toBe('Th');
    expect(move('He', 'ArrowUp')).toBe('He');
    expect(move('Lr', 'ArrowDown')).toBe('Lr');
  });

  it('Home/End go to row ends; Ctrl+Home/End go to grid ends', () => {
    expect(move('Fe', 'Home')).toBe('K');
    expect(move('Fe', 'End')).toBe('Kr');
    expect(move('Fe', 'Home', true)).toBe('H');
    expect(move('Fe', 'End', true)).toBe('Lr');
  });

  it('returns current for an empty grid', () => {
    expect(nextGridIndex([], 0, 'ArrowRight')).toBe(0);
  });
});

describe('VialGrid', () => {
  it('renders a valid grid > row > gridcell structure with 118 cells', () => {
    render(<VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={() => {}} />);
    const grid = screen.getByRole('grid');
    const rows = within(grid).getAllByRole('row');
    expect(rows).toHaveLength(9);
    expect(within(grid).getAllByRole('gridcell')).toHaveLength(118);
    for (const row of rows) {
      for (const child of Array.from(row.children)) {
        expect(child.getAttribute('role')).toBe('gridcell');
      }
    }
  });

  it('uses a single roving tab stop', () => {
    const { container } = render(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={() => {}} />
    );
    expect(container.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1);
  });

  it('renders tradable vials with liquid, symbol, number and live price', () => {
    const { container } = render(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={() => {}} />
    );
    const gold = container.querySelector('[data-symbol="Au"]')!;
    expect(gold.getAttribute('data-vial-state')).toBe('tradable');
    expect(gold.className).toContain('vial-tradable');
    expect(gold.querySelector('[data-liquid]')).not.toBeNull();
    expect(gold.querySelector('[data-cork]')).toBeNull();
    expect(gold.textContent).toContain('Au');
    expect(gold.textContent).toContain('79');
    expect(gold.querySelector('[data-live-price]')!.textContent).toBe('◈ 85,500.00 / kg');
    expect(container.querySelectorAll('[data-vial-state="tradable"]')).toHaveLength(
      ELEMENTS.filter((e) => e.tradable).length
    );
  });

  it('renders corked vials dim with a cork and no liquid or price', () => {
    const { container } = render(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={() => {}} />
    );
    const hydrogen = container.querySelector('[data-symbol="H"]')!;
    expect(hydrogen.getAttribute('data-vial-state')).toBe('corked');
    expect(hydrogen.className).toContain('vial-corked');
    expect(hydrogen.querySelector('[data-cork]')).not.toBeNull();
    expect(hydrogen.querySelector('[data-liquid]')).toBeNull();
    expect(hydrogen.querySelector('[data-live-price]')).toBeNull();
  });

  it('opens tradable vials on click, but not corked ones or when trading is disabled', () => {
    const onOpen = vi.fn();
    const { container, rerender } = render(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={onOpen} />
    );
    fireEvent.click(container.querySelector('[data-symbol="H"]')!);
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(container.querySelector('[data-symbol="Cu"]')!);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen.mock.calls[0][0].symbol).toBe('Cu');

    rerender(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={onOpen} tradingEnabled={false} />
    );
    fireEvent.click(container.querySelector('[data-symbol="Cu"]')!);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});

describe('VialGrid keyboard navigation', () => {
  const cell = (container: HTMLElement, symbol: string) =>
    container.querySelector<HTMLElement>(`[data-symbol="${symbol}"]`)!;

  it('moves focus and the single tab stop with arrow keys', () => {
    const { container } = render(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={() => {}} />
    );
    const hydrogen = cell(container, 'H');
    expect(hydrogen.tabIndex).toBe(0);
    hydrogen.focus();
    fireEvent.keyDown(hydrogen, { key: 'ArrowDown' });
    const lithium = cell(container, 'Li');
    expect(document.activeElement).toBe(lithium);
    expect(lithium.tabIndex).toBe(0);
    expect(hydrogen.tabIndex).toBe(-1);
    expect(container.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1);

    fireEvent.keyDown(lithium, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(cell(container, 'Be'));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(cell(container, 'Ne'));
  });

  it('prevents default scrolling for arrow keys and Space', () => {
    const { container } = render(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={() => {}} />
    );
    const hydrogen = cell(container, 'H');
    expect(fireEvent.keyDown(hydrogen, { key: 'ArrowDown' })).toBe(false);
    expect(fireEvent.keyDown(cell(container, 'Li'), { key: ' ' })).toBe(false);
  });

  it('opens tradable vials with Enter/Space only when trading is enabled', () => {
    const onOpen = vi.fn();
    const { container, rerender } = render(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={onOpen} />
    );
    fireEvent.keyDown(cell(container, 'H'), { key: 'Enter' });
    expect(onOpen).not.toHaveBeenCalled();
    const copper = cell(container, 'Cu');
    copper.focus();
    fireEvent.keyDown(copper, { key: 'Enter' });
    fireEvent.keyDown(copper, { key: ' ' });
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onOpen.mock.calls.every(([e]) => e.symbol === 'Cu')).toBe(true);

    rerender(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={onOpen} tradingEnabled={false} />
    );
    fireEvent.keyDown(copper, { key: 'Enter' });
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('renders a solid 2px accent focus outline on cells', () => {
    const { container } = render(
      <VialGrid elements={ELEMENTS} livePrice={livePrice} onOpen={() => {}} />
    );
    const classes = cell(container, 'Cu').className.split(' ');
    for (const c of [
      'focus-visible:outline-solid',
      'focus-visible:outline-2',
      'focus-visible:outline-accent',
    ]) {
      expect(classes).toContain(c);
    }
  });
});

describe('Vial corked tooltip', () => {
  const hydrogen = byNumber(1);

  it('shows the cork reason on hover and hides it on leave', () => {
    render(<Vial element={hydrogen} tabIndex={0} />);
    const cell = screen.getByRole('gridcell');
    const tooltip = document.getElementById(cell.getAttribute('aria-describedby')!)!;
    expect(tooltip.getAttribute('role')).toBe('tooltip');
    expect(tooltip.hidden).toBe(true);
    fireEvent.mouseEnter(cell);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toContain(hydrogen.corkReason!);
    fireEvent.mouseLeave(cell);
    expect(tooltip.hidden).toBe(true);
  });

  it('shows the cork reason on focus and dismisses with Escape', () => {
    render(<Vial element={hydrogen} tabIndex={0} />);
    const cell = screen.getByRole('gridcell');
    fireEvent.focus(cell);
    expect(screen.getByRole('tooltip').textContent).toContain(hydrogen.corkReason!);
    fireEvent.keyDown(cell, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.blur(cell);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
