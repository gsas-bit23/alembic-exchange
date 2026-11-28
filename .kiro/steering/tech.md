# Tech Steering — Alembic Exchange

## Stack

| Concern     | Choice                              |
|-------------|-------------------------------------|
| Framework   | Next.js 15+ (App Router)           |
| Language    | TypeScript (strict mode)            |
| Styling     | Tailwind CSS v4                     |
| State       | React state + `localStorage` persistence |
| Price data  | Static JSON (`src/data/prices.json`) |
| Sound       | Web Audio API (no external audio files required) |
| Charts      | Lightweight inline SVG or a small library (e.g. recharts) — must not exceed Vercel free limits |
| Hosting     | Vercel free tier                    |
| Testing     | Vitest (`vitest --run`) + Testing Library |

## Conventions

- **Types in `src/types.ts`**: `Element`, `Vial`, `TradableVial`, `CorkedVial`, `Purse`, `PortfolioItem`, `TradeRecord`, `PriceRecord`, `LivePrice`.
- **Naming**: PascalCase for components/types, camelCase for variables/functions, kebab-case for filenames.
- **Currency**: All money values are `Gold_Crown` numbers internally, pegged 1:1 to USD. Format for display as `◈ X,XXX.XX`.
- **Quantities**: All weights in kg, typed as `number`, never strings in state.
- **localStorage keys**: namespaced as `alembic-exchange:*` (e.g. `alembic-exchange:purse`, `alembic-exchange:portfolio`, `alembic-exchange:trade-history`).
- **Access localStorage only in `useEffect` or event handlers**, never during initial render, to avoid hydration mismatch errors.
- **Randomness**: `Spirit_Tick` must use a single seeded PRNG instance so tick behaviour is testable; re-seed on session start only.

## Accessibility Requirements

- Minimum 4.5:1 text contrast (WCAG AA). Dark background `#1a1008` base; check text colours against it.
- `prefers-reduced-motion: reduce` disables all keyframe animations.
- Vial grid: `role="grid"` / `role="gridcell"`, arrow-key navigation.
- Element drawer: `role="dialog"`, focus trap, Escape to close, focus returned to trigger.
- `aria-live="polite"` for trade confirmations.

## Testing Strategy

- **Unit (Vitest)**: Spirit_Tick maths (clamping, determinism), Purse/Portfolio calculations (buy, sell, average cost, P&L), fee application, localStorage save/load round-trip.
- **Property-based tests**: `parse(format(state)) == state` for localStorage persistence; `multiplier × reference == live` for prices.
- **Integration (Testing Library)**: Vial grid renders 118 cells, drawer opens/closes, buy flow end-to-end, reset-account flow.
- **Smoke**: build passes, `next build` produces static output.

## Performance

- Target Lighthouse ≥ 80.
- All images/animation CSS-only (no heavy video or GIF assets).
- Fonts via `next/font/google` (e.g. Cinzel + Inter) to avoid render-blocking.
