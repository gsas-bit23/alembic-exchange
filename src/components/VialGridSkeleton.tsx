// Static, server-renderable placeholder for the vial grid (Req 10.4). Rendered
// in the initial HTML shell so the page shows meaningful content before client
// JS loads on slow connections. No hooks, no client JS.

export interface SkeletonCell {
  /** 1-based CSS grid column (1–18). */
  col: number;
  /** 1-based CSS grid row; row 8 is a spacer, rows 9–10 are the f-block. */
  row: number;
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** 118 cell positions in the standard 18-column periodic-table layout. */
export const SKELETON_CELLS: readonly SkeletonCell[] = [
  ...[1, 18].map((col) => ({ col, row: 1 })),
  ...[2, 3].flatMap((row) => [...range(1, 2), ...range(13, 18)].map((col) => ({ col, row }))),
  ...[4, 5, 6, 7].flatMap((row) => range(1, 18).map((col) => ({ col, row }))),
  // Lanthanides / actinides (Ce–Lu, Th–Lr), offset below the main table.
  ...[9, 10].flatMap((row) => range(4, 17).map((col) => ({ col, row }))),
];

export function VialGridSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="card-glass w-full overflow-x-auto rounded-2xl p-3 sm:p-4"
      data-testid="vial-grid-skeleton"
    >
      <p className="sr-only">Loading the vial shelf…</p>
      <div
        aria-hidden="true"
        className="grid min-w-[40rem] gap-1"
        style={{
          gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
          gridTemplateRows: 'repeat(7, auto) 0.75rem repeat(2, auto)',
        }}
      >
        {SKELETON_CELLS.map(({ col, row }) => (
          <div
            key={`${row}-${col}`}
            data-skeleton-cell=""
            className="aspect-[3/4] animate-pulse rounded-md border border-line bg-glass motion-reduce:animate-none"
            style={{ gridColumn: col, gridRow: row }}
          />
        ))}
      </div>
    </div>
  );
}

export default VialGridSkeleton;
