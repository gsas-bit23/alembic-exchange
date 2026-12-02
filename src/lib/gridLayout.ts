// Periodic-table placement for the vial grid (Req 1.1): 18 columns × 7 main
// rows, a spacer row 8, then the lanthanide (row 9) and actinide (row 10)
// f-block rows. Matches SKELETON_CELLS in VialGridSkeleton.tsx.

import type { ElementInfo } from './types';

export interface GridPosition {
  /** 1-based CSS grid column (1–18). */
  col: number;
  /** 1-based CSS grid row; row 8 is a spacer, rows 9–10 are the f-block. */
  row: number;
}

export const GRID_COLUMNS = 18;
export const F_BLOCK_SPACER_ROW = 8;

/** Ce–Lu (58–71) and Th–Lr (90–103) sit in the offset f-block rows at cols 4–17. */
export function gridPosition(element: Pick<ElementInfo, 'number' | 'group' | 'period'>): GridPosition {
  const n = element.number;
  if (n >= 58 && n <= 71) return { row: 9, col: 4 + (n - 58) };
  if (n >= 90 && n <= 103) return { row: 10, col: 4 + (n - 90) };
  return { row: element.period, col: element.group };
}

export interface GridRow<T> {
  row: number;
  cells: { element: T; position: GridPosition }[];
}

/** Groups elements into visual rows (ascending), each sorted left-to-right. */
export function buildGridRows<T extends Pick<ElementInfo, 'number' | 'group' | 'period'>>(
  elements: readonly T[]
): GridRow<T>[] {
  const byRow = new Map<number, GridRow<T>['cells']>();
  for (const element of elements) {
    const position = gridPosition(element);
    const cells = byRow.get(position.row) ?? [];
    cells.push({ element, position });
    byRow.set(position.row, cells);
  }
  return [...byRow.entries()]
    .sort(([a], [b]) => a - b)
    .map(([row, cells]) => ({
      row,
      cells: cells.sort((a, b) => a.position.col - b.position.col),
    }));
}

/** Keys handled by the vial grid's roving focus (Req 1.8, 6.10). */
export type GridNavKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End';

export interface GridNavModifiers {
  /** Ctrl+Home / Ctrl+End jump to the first / last cell of the whole grid. */
  ctrlKey?: boolean;
}

export function isGridNavKey(key: string): key is GridNavKey {
  return (
    key === 'ArrowLeft' ||
    key === 'ArrowRight' ||
    key === 'ArrowUp' ||
    key === 'ArrowDown' ||
    key === 'Home' ||
    key === 'End'
  );
}

/**
 * Returns the index of the cell that should receive focus after `key` is
 * pressed on the cell at `current`. `positions` must be in reading order
 * (row ascending, then column), as produced by flattening `buildGridRows`.
 *
 * - Left/Right step through reading order, so they cross gaps and wrap to the
 *   adjacent row; they stop at the first/last cell.
 * - Up/Down move to the nearest occupied row above/below (skipping the spacer
 *   row and empty stretches), picking the cell whose column is closest to the
 *   current one (ties go left); they stop at the top/bottom row.
 * - Home/End go to the start/end of the current row (with Ctrl: whole grid).
 *
 * Returns `current` when no movement is possible or `positions` is empty.
 */
export function nextGridIndex(
  positions: readonly GridPosition[],
  current: number,
  key: GridNavKey,
  { ctrlKey = false }: GridNavModifiers = {}
): number {
  const last = positions.length - 1;
  if (last < 0) return current;
  const from = Math.min(Math.max(current, 0), last);
  const here = positions[from];

  switch (key) {
    case 'ArrowLeft':
      return Math.max(from - 1, 0);
    case 'ArrowRight':
      return Math.min(from + 1, last);
    case 'Home':
    case 'End': {
      if (ctrlKey) return key === 'Home' ? 0 : last;
      let target = from;
      if (key === 'Home') {
        while (target > 0 && positions[target - 1].row === here.row) target--;
      } else {
        while (target < last && positions[target + 1].row === here.row) target++;
      }
      return target;
    }
    case 'ArrowUp':
    case 'ArrowDown': {
      const up = key === 'ArrowUp';
      // Closest occupied row in the requested direction.
      let targetRow: number | undefined;
      for (const p of positions) {
        if (up ? p.row < here.row : p.row > here.row) {
          if (targetRow === undefined || (up ? p.row > targetRow : p.row < targetRow)) {
            targetRow = p.row;
          }
        }
      }
      if (targetRow === undefined) return from;
      let best = from;
      let bestDistance = Infinity;
      positions.forEach((p, i) => {
        if (p.row !== targetRow) return;
        const distance = Math.abs(p.col - here.col);
        // Strict < keeps the leftmost cell on ties (reading order is col-ascending).
        if (distance < bestDistance) {
          best = i;
          bestDistance = distance;
        }
      });
      return best;
    }
  }
}
