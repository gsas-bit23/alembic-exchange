# Tech Steering — Alembic Exchange

## Stack

| Concern     | Choice                              |
|-------------|-------------------------------------|
| Framework   | Next.js 15.5 (App Router), static export (`output: 'export'` in `next.config.ts`) |
| Language    | TypeScript (strict mode)            |
| Styling     | Tailwind CSS v4, CSS-first: theme tokens in `src/app/globals.css` (`@theme`). There is no `tailwind.config.ts`; PostCSS via `@tailwindcss/postcss` |
| Fonts       | `next/font/google` in `src/app/fonts.ts` (Cinzel → `--font-display` / `font-display`, Inter → `--font-sans`) |
| State       | React context (`MarketProvider`, `AccountProvider`) + `localStorage` persistence |
| Price data  | Static JSON (`src/data/prices.json`), validated by `parsePriceRecords` in `src/lib/pricesData.ts` |
| Sound       | Web Audio API drone (`src/lib/ambientAudio.ts`), no audio files |
| Charts      | Inline SVG (`PriceChart.tsx` + `src/lib/chartScale.ts`), no chart library |
| Linting     | ESLint 9 flat config `eslint.config.mjs` (next/core-web-vitals + next/typescript). `.eslintrc.json` is stale and ignored by ESLint 9 |
| Hosting     | Vercel free tier                    |
| Testing     | Vitest + Testing Library + fast-check + axe-core (jsdom) |

## Conventions

- **Types in `src/lib/types.ts`**: `PRICE_SOURCES` / `PriceSource`, `PriceRecord`, `ElementInfo`, `PortfolioItem`, `TradeRecord`, `AccountState`, `LedgerError` / `LedgerErrorKind`, `StorageError`. Market types (`PricePoint`, `MarketState`) live in `src/lib/marketEngine.ts`.
- **Import alias**: `@/` → `src/` (tsconfig and `vitest.config.ts`).
- **Naming**: PascalCase for components/types and component filenames (`VialGrid.tsx`), camelCase for variables/functions and `src/lib` filenames (`spiritTick.ts`).
- **Pure logic in `src/lib`**: ledger functions return results or `LedgerError` instead of throwing; React components stay thin.
- **Currency**: All money values are `Gold_Crown` numbers internally, pegged 1:1 to USD. Format via `src/lib/format.ts` (`formatPurse` → `◈ X,XXX.XX`, `formatLivePrice` → `◈ X.XX / kg`).
- **Ledger constants** (`src/lib/ledger.ts`): `FEE_RATE = 0.005`, `STARTING_PURSE = 10_000`.
- **Quantities**: All weights in kg, typed as `number`, never strings in state.
- **localStorage**: one versioned key, `alembic-exchange:v1:account` (`STORAGE_KEY` in `src/lib/storage.ts`), holding the whole `AccountState` (`purse`, `portfolio`, `tradeHistory`). Bump the version segment on breaking shape changes. No entry → `defaultAccount()`; corrupt or unavailable storage throws `StorageError`, and the app falls back to in-memory state with a `StorageWarningBanner`.
- **Access localStorage only in `useEffect` or event handlers**, never during initial render, to avoid hydration mismatch errors.
- **Randomness**: `Spirit_Tick` uses a single seeded PRNG (`createSpiritRng` in `src/lib/spiritTick.ts`) held by `MarketProvider`; seeded once per session (`createSeed()`, or a `seed` prop in tests). Tick state is never persisted.
- **Focus outlines (Tailwind v4)**: use `focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle`. Include `outline-solid` explicitly; `outline-none` conflicts with the width utility in v4.

## Accessibility Requirements

- Minimum 4.5:1 text contrast (WCAG AA). Dark background `#1a1008` (`--color-night`, `NIGHT_BG` in `src/lib/contrast.ts`); check text colours with `contrastRatio`.
- `prefers-reduced-motion: reduce` disables all keyframe animations (single media block in `globals.css`).
- Vial grid: `role="grid"` / `role="gridcell"`, arrow-key navigation (`src/lib/gridLayout.ts`).
- Element drawer: `role="dialog"`, `aria-modal="true"`, focus trap, Escape to close, focus returned to trigger.
- `aria-live="polite"` for trade confirmations; sound toggle uses `aria-pressed`.

## Testing Strategy

- **Run**: `npm test` or `./node_modules/.bin/vitest --run`. Tests match `src/**/*.test.{ts,tsx}`, colocated with source (`*.test.ts[x]`, `*.property.test.ts`, `*.smoke.test.ts`); a11y suites at `src/a11y*.test.ts[x]`.
- **Assertions**: jest-dom matchers are not registered (no setup file). Use plain Vitest assertions, e.g. `expect(el.getAttribute('aria-pressed')).toBe('true')`, not `toHaveAttribute`.
- **Unit**: Spirit_Tick maths (clamping, determinism), market scheduling, ledger buy/sell/average cost/P&L, fee application, price-data validation, grid layout, chart scaling.
- **Property-based (fast-check)**: storage `parse(format(state)) == state`; `multiplier × reference == live`; ledger invariants; trade-history ordering/filtering.
- **Integration (Testing Library)**: vial grid renders 118 cells, drawer opens/closes, buy flow end-to-end, reset-account flow, providers.
- **Accessibility**: axe-core scan, contrast matrix, reduced-motion CSS checks.
- **Smoke**: `vercel.json`/`package.json` deploy config, hook JSON files, no outbound network calls / `use server` / `process.env` in `src`.

## Performance

- Target Lighthouse ≥ 80.
- All images/animation CSS-only (no heavy video or GIF assets).
- Fonts via `next/font/google` (Cinzel + Inter) to avoid render-blocking.
