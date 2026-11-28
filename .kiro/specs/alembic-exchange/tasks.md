# Implementation Plan: Alembic Exchange

## Overview

Build the Alembic Exchange haunted paper-trading app as a fully client-side Next.js (App Router) static export. Pure logic (spirit tick, ledger, storage, format) lives in `src/lib/` and is covered by property-based tests with fast-check; React components consume that logic through `MarketProvider` and `AccountProvider` contexts. Tasks proceed: scaffold → data → lib → providers → UI components → pages → theming → tests → build config. Each task references the requirements clauses it satisfies.

## Tasks

- [x] 1. Scaffold Next.js project with TypeScript, Tailwind, and test tooling
  - Initialize a Next.js 15+ App Router project with `output: 'export'` static export, TypeScript strict mode, Tailwind CSS v4, ESLint
  - Install and configure Vitest (jsdom environment, `include: ['src/**/*.test.{ts,tsx}']`) and fast-check
  - Create `vitest.config.ts` per design Testing Strategy; add `test` script using `vitest --run`
  - Create `vercel.json` pinning build command and output directory
  - _Requirements: 10.2, 10.3, 10.6_

- [x] 2. Create seed data files
  - [x] 2.1 Create `src/data/elements.json` with all 118 elements
    - Fields per `ElementInfo`: number, symbol, name, group, period, uses (≤80 words), tradable, corkReason (for non-tradables, e.g. "no commercial market", "radioactive — sealed for safety"), vialColor
    - _Requirements: 1.1, 1.3, 1.4, 1.7_
  - [x] 2.2 Create `src/data/prices.json` with 25–40 PriceRecords
    - Each: symbol, name, priceUsdPerKg (USGS MCS 2026 / World Bank Pink Sheet reference values), source, asOf, vialColor, kind (element|mineral)
    - Mark matching elements `tradable: true` in elements.json
    - _Requirements: 2.1, 1.7_
  - [x] 2.3 Create `.kiro/steering/prices-sources.md`
    - Document USGS/World Bank source URLs, as-of dates per commodity, update instructions
    - _Requirements: 8.5_
  - [ ]* 2.4 Write data smoke tests
    - prices.json has 25–40 entries with required fields; elements.json has exactly 118 entries
    - _Requirements: 1.7, 2.1_

- [x] 3. Implement core types and pure logic modules
  - [x] 3.1 Create `src/lib/types.ts`
    - `PriceRecord`, `ElementInfo`, `PortfolioItem`, `TradeRecord`, `AccountState`, `LedgerError` per design
    - _Requirements: design Components and Interfaces_
  - [x] 3.2 Implement `src/lib/spiritTick.ts`
    - mulberry32 `createSpiritRng(seed)`, `nextMultiplier(m, rng)` (±5% step), `clampMultiplier` to [0.5, 2.0], `livePrice(p, m) = p × m`
    - Seed from `crypto.getRandomValues`, fallback `Date.now()`
    - _Requirements: 2.3, 2.4, 2.8_
  - [x] 3.3 Implement `src/lib/ledger.ts`
    - `executeBuy` / `executeSell` (fee 0.005, weighted average cost, realised P&L, holding removal at 0), `validateBuy` / `validateSell` returning `InsufficientCrowns` / `InsufficientHoldings`, `portfolioValue`, `unrealisedPnl`, `defaultAccount` (purse 10,000)
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1, 4.2_
  - [x] 3.4 Implement `src/lib/storage.ts`
    - `saveAccount` / `loadAccount` / `resetAccount` under single key `alembic-exchange:v1:account`; try/catch with `StorageError`; default 10,000 purse on first visit
    - _Requirements: 3.1, 3.8, 3.9, 4.7_
  - [x] 3.5 Implement `src/lib/format.ts` and `src/lib/tradeHistory.ts`
    - `formatPurse` → "◈ X,XXX.XX"; `formatLivePrice` → "◈ X.XX / kg"; `sortDescByTimestamp`, `filterBySymbol` (case-insensitive)
    - _Requirements: 1.5, 3.2, 4.4, 4.5_
  - [x] 3.6 Write property tests for spiritTick
    - **Property 1: Spirit tick clamp bounds — Validates: Requirements 2.4**
    - **Property 2: Live price determinism — Validates: Requirements 2.8**
    - Fixed-seed PRNG; fast-check varies seeds; ≥100 runs
  - [x] 3.7 Write property tests for ledger
    - **Property 3: Transaction fee formula — Validates: Requirements 3.5**
    - **Property 4: Weighted average cost correctness — Validates: Requirements 3.3**
    - **Property 5: Ledger conservation on buy and sell — Validates: Requirements 3.3, 3.4**
    - **Property 6: Insufficient balance rejection — Validates: Requirements 3.6, 3.7**
    - **Property 8: Per-item unrealised P&L formula — Validates: Requirements 4.2**
    - **Property 9: Portfolio P&L additivity — Validates: Requirements 4.3**
  - [x] 3.8 Write property tests for storage, format, tradeHistory
    - **Property 7: Account persistence round-trip — Validates: Requirements 3.8**
    - **Property 12: Price display format round-trip — Validates: Requirements 1.5, 3.2**
    - **Property 10: Trade history reverse-chronological order — Validates: Requirements 4.4**
    - **Property 11: Trade history filter soundness — Validates: Requirements 4.5**

- [x] 4. Checkpoint - Pure logic green
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Implement state providers
  - [ ] 5.1 Implement `MarketProvider`
    - Load prices.json/elements.json immutably; session-only `multipliers` and `priceHistory` (ring buffer, 120 points); single `setInterval(1000)` scheduler ticking each symbol on its own 15–60s delay; pause on `document.visibilityState === 'hidden'`; `livePrice(symbol)` = reference × multiplier
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.8_
  - [ ] 5.2 Implement `AccountProvider`
    - Hydrate from `loadAccount` in `useEffect` (never during first render); route all mutations through `ledger.ts` pure functions; persist after every transaction; warning banner + in-memory fallback on StorageError
    - _Requirements: 3.1, 3.8, 4.7_

- [ ] 6. Implement haunted theme and layout shell
  - [ ] 6.1 Configure Tailwind theme, fonts, and keyframe animations
    - Candlelit palette anchored on `#1a1008`, text contrast ≥ 4.5:1; Cinzel (display) + sans body via `next/font/google`; bubbling liquid and flickering glow keyframes (≥3 opacity/shadow steps); `motion-reduce:` variants substituting static styles
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6_
  - [ ] 6.2 Build root `layout.tsx`, Header (purse display "◈ X,XXX.XX", About link, sound toggle slot), and `Disclaimer` footer
    - Disclaimer on every page; simulated-market label italic/distinct colour adjacent to live prices
    - _Requirements: 3.2, 7.1, 7.4, 7.5_
  - [ ] 6.3 Build error/loading states for prices data
    - Error state with trading disabled and retry hint when prices.json fails to load; grid skeleton in initial HTML shell for Fast 3G
    - _Requirements: 2.7, 10.4_

- [ ] 7. Implement the VialGrid
  - [ ] 7.1 Build `Vial` and `VialGrid` components
    - 18×7 + 2 f-block rows; `role="grid"`/`gridcell"; tradable: coloured liquid fill, glowing border, symbol, atomic number, live price "◈ X.XX / kg"; corked: dim, cork stopper, tooltip on hover/focus showing corkReason
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [ ] 7.2 Implement keyboard navigation
    - Single Tab stop, arrow keys move between cells, Enter/Space opens drawer, 2px AA focus outlines
    - _Requirements: 1.6, 1.8, 6.7, 6.10_
  - [ ] 7.3 Write component test for corked tooltip
    - **Property 13: Tooltip content equals cork reason — Validates: Requirements 1.4**
  - [ ]* 7.4 Write VialGrid integration tests
    - 118 cells render; tradable/corked classes; arrow-key navigation; click opens drawer
    - _Requirements: 1.1, 1.2, 1.3_

- [ ] 8. Implement ElementDrawer with PriceChart and TradeForm
  - [ ] 8.1 Build `PriceChart` (inline SVG polyline)
    - Session price history, labelled time and crowns/kg axes as SVG `<text>`, `<title>` for a11y
    - _Requirements: 5.2_
  - [ ] 8.2 Build `TradeForm`
    - Buy/sell toggle, kg input, live fee preview, confirm disabled with "Insufficient gold crowns" / "Insufficient holdings" messages, trade executes via AccountProvider
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.7, 5.3_
  - [ ] 8.3 Build `ElementDrawer`
    - Element details, Reference_Price with source/as-of, Live_Price + simulated label, `role="dialog"` `aria-modal="true"`, focus trap, Escape close, focus return, 200–300ms slide suppressed under reduced motion; `aria-live="polite"` announcement on completed trade
    - _Requirements: 5.1, 5.4, 5.5, 5.6, 5.7, 6.8, 6.9_
  - [ ]* 8.4 Write drawer integration tests
    - Open/close, Escape, focus return, buy flow end-to-end (purse reduced, portfolio updated, trade record present)
    - _Requirements: 3.3, 5.4, 5.5_

- [ ] 9. Implement Portfolio and Trade History pages
  - [ ] 9.1 Build home page (`src/app/page.tsx`)
    - Providers + VialGrid + drawer wiring + portfolio summary
    - _Requirements: 1.1, 5.3_
  - [ ] 9.2 Build `PortfolioTable` and portfolio page
    - Per-holding: name, symbol, qty, avg cost, live price, unrealised P&L (crowns + %), re-rendered on tick; summary row (invested, current, total P&L); empty state "Your alembic is empty…"; reset-account action with confirmation dialog
    - _Requirements: 3.9, 4.1, 4.2, 4.3, 4.6_
  - [ ] 9.3 Build `TradeHistory` panel with filter
    - Reverse-chronological records: timestamp, name, action, qty, price/kg, fee, net crowns; text-input element filter
    - _Requirements: 4.4, 4.5_
  - [ ]* 9.4 Write portfolio/history integration tests
    - Empty state, P&L row, filter behaviour, reset flow
    - _Requirements: 4.4, 4.5, 4.6, 3.9_

- [ ] 10. Checkpoint - Core app functional
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Implement SoundToggle and About page
  - [ ] 11.1 Build `SoundToggle`
    - Off by default, `aria-pressed`; Web Audio procedural ambient drone (detuned oscillators + filtered noise), volume cap 0.5, no audio files
    - _Requirements: 6.5, 6.8_
  - [ ] 11.2 Build About page / Credits modal
    - USGS public-domain attribution, World Bank CC BY 4.0 text "World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0" with link to `https://www.worldbank.org/en/research/commodity-markets`
    - _Requirements: 7.2, 7.3, 7.5_

- [ ] 12. Create Kiro agent hooks
  - [ ] 12.1 Create `.kiro/hooks/lint-on-save.json`, `test-on-save.json`, `prices-source-sync.json`, `accessibility-reminder.json`
    - Concise, actionable messages per hook (lint/type-check on .ts/.tsx save, `vitest --run` on src/ save, prices-sources.md sync reminder, a11y reminder on component changes)
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ] 13. Accessibility audit and final polish
  - [ ] 13.1 Verify ARIA roles, labels, contrast, keyboard flows
    - Audit grid/dialog/toggle/aria-live; contrast matrix ≥ 4.5:1; keyboard-only operation; reduced-motion statics
    - _Requirements: 6.1, 6.6, 6.7, 6.8, 6.9, 6.10_
  - [ ]* 13.2 Add advanced animation polish
    - Extra candlelight flicker layers, drawer easing refinements (beyond baseline requirements)
    - _Requirements: 6.2, 6.3_

- [ ] 14. Production build, Lighthouse, and deployment config
  - [ ] 14.1 Ensure `next build` static export passes with no TypeScript errors
    - _Requirements: 10.3_
  - [ ] 14.2 Verify `vercel.json` and deployment readiness
    - Deployable via `vercel deploy`, free-tier only, no runtime paid API calls (all data from bundled prices.json)
    - _Requirements: 10.2, 10.5, 10.6_
  - [ ] 14.3 Run Lighthouse check (desktop) and address regressions
    - Target ≥ 80 performance; note score in README (manual step if tooling unavailable)
    - _Requirements: 10.1_

- [ ] 15. Final checkpoint - All tests pass, build green
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 16. Update steering files to reflect implementation
  - [ ] 16.1 Reconcile `tech.md`/`structure.md` with actual layout (purse.ts vs ledger.ts naming, keys)
    - _Requirements: 8.2, 8.3, 8.4_

## Notes

- Property-based test tasks (3.6–3.8, 7.3) are **required**; they validate the 13 correctness properties from the design's Correctness Properties section.
- Tasks marked with `*` are optional (integration tests, data smoke tests, animation polish) and can be skipped for a faster MVP.
- The model MUST implement all sub-tasks not postfixed with `*` and MUST NOT implement those postfixed with `*` (test/optional tasks beyond required property tests).
- Each task references granular requirement clauses for traceability to requirements.md.
- Lighthouse measurement (14.3) requires a deployed URL; treat as a verification step with manual fallback if no deployment exists.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "3.1"] },
    { "id": 2, "tasks": ["2.3", "2.4", "3.2", "3.3"] },
    { "id": 3, "tasks": ["3.4", "3.5"] },
    { "id": 4, "tasks": ["3.6", "3.7"] },
    { "id": 5, "tasks": ["3.8"] },
    { "id": 6, "tasks": ["4"] },
    { "id": 7, "tasks": ["5.1", "5.2"] },
    { "id": 8, "tasks": ["6.1", "6.3"] },
    { "id": 9, "tasks": ["6.2"] },
    { "id": 10, "tasks": ["7.1"] },
    { "id": 11, "tasks": ["7.2", "7.3"] },
    { "id": 12, "tasks": ["8.1", "8.2"] },
    { "id": 13, "tasks": ["8.3"] },
    { "id": 14, "tasks": ["7.4", "8.4"] },
    { "id": 15, "tasks": ["9.1"] },
    { "id": 16, "tasks": ["9.2", "9.3"] },
    { "id": 17, "tasks": ["9.4"] },
    { "id": 18, "tasks": ["10"] },
    { "id": 19, "tasks": ["11.1", "11.2"] },
    { "id": 20, "tasks": ["12.1"] },
    { "id": 21, "tasks": ["13.1", "13.2"] },
    { "id": 22, "tasks": ["14.1"] },
    { "id": 23, "tasks": ["14.2"] },
    { "id": 24, "tasks": ["14.3"] },
    { "id": 25, "tasks": ["15"] },
    { "id": 26, "tasks": ["16.1"] }
  ]
}
```
