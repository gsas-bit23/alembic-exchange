# Design Document — Alembic Exchange

## Overview

Alembic Exchange is a fully client-side Next.js (App Router) application. The periodic table is rendered as a grid of glass vials; 25–40 "tradable" vials carry reference prices in USD/kg bundled as static JSON (USGS MCS 2026, World Bank Pink Sheet), and an in-session "spirit tick" random walk moves prices live within clamped bounds (50%–200% of reference). Users paper-trade with a purse of 10,000 fictional gold crowns (1 crown = 1 USD), with a 0.5% fee per trade. All state (purse, portfolio, trade history) persists in `localStorage`; the market simulation never persists.

The design separates pure logic from React components: all price math, ledger math, and persistence live in framework-free modules under `src/lib/`, which makes them directly testable with property-based tests. Components consume that logic through two React contexts (market state and account state).

Design decisions and rationale:

- **Static export, no server.** The app is a `next build` static export deployed to Vercel free tier. No paid APIs, no database. All data is bundled JSON. (Meets Req 10.2–10.5.)
- **Pure core, thin shell.** `spiritTick.ts`, `ledger.ts`, `storage.ts`, and `format.ts` are pure (or explicitly I/O-isolated) modules so correctness can be verified by property-based testing, as the steering file's testing strategy requires.
- **Self-built SVG chart.** A recharts dependency is avoidable for a single line chart; a small inline SVG polyline chart (~100 lines) keeps the bundle small and the Lighthouse score high. Axes are labelled with plain SVG text. (Meets Req 5.2 with zero paid/external services.)
- **Seeded PRNG for the spirit tick.** A single mulberry32-seeded PRNG instance drives all random walks, so tick sequences are reproducible in tests. Clamping is a pure function applied per tick. (Meets Req 2.3–2.4, 2.8.)
- **Session-only price state.** Live prices and per-element price history live in React state only; on reload they reset to reference prices. (Meets Req 2.6.)

## Architecture

### High-level data flow

```mermaid
flowchart LR
    subgraph Static_Data
        prices[prices.json] 
        elements[elements.json]
    end
    subgraph Pure_Logic [src/lib — no React]
        ST[spiritTick.ts<br/>seeded random walk + clamp]
        LG[ledger.ts<br/>buy/sell/fee/avg cost/P&L]
        STG[storage.ts<br/>localStorage read/write]
        FMT[format.ts<br/>crown & kg formatting]
    end
    subgraph React_Layers
        MP[MarketProvider<br/>live prices + history]
        AP[AccountProvider<br/>purse/portfolio/history]
        UI[VialGrid, ElementDrawer,<br/>PortfolioTable, TradeHistory...]
    end
    prices --> MP
    elements --> MP
    MP -- tick every 15-60s --> ST
    ST -- Live_Price --> MP
    MP -- Live_Price --> UI
    UI -- trade intent --> AP
    AP -- pure ops --> LG
    LG -- new state --> AP
    AP -- persist on change --> STG
    STG -- hydrate on load --> AP
    UI -- display strings --> FMT
```

### Component tree

```mermaid
graph TD
    Layout[root layout.tsx<br/>theme, fonts, Disclaimer, SoundToggle]
    Home[home page.tsx]
    Portfolio[portfolio page.tsx]
    About[about page.tsx]
    Layout --> Home
    Layout --> Portfolio
    Layout --> About
    Home --> Header[Header: purse display, sound toggle, About link]
    Home --> VialGrid[VialGrid role=grid]
    VialGrid --> Vial[Vial role=gridcell ×118]
    Vial --> Drawer[ElementDrawer role=dialog]
    Drawer --> Chart[PriceChart SVG]
    Drawer --> TradeForm[TradeForm buy/sell + fee preview]
    Portfolio --> PortfolioTable[PortfolioTable + summary row]
    Portfolio --> TradeHistoryPanel[TradeHistory with element filter]
```

### State management

No global state library. Two React contexts, both client components (`'use client'`):

1. **`MarketProvider`** — holds:
   - `referencePrices: Record<symbol, PriceRecord>` (loaded once from bundled JSON, immutable),
   - `multipliers: Record<symbol, number>` (spirit tick state, session-only),
   - `priceHistory: Record<symbol, {t: number, price: number}[]>` (session-only ring buffer, capped at 120 points per element),
   - a single `setInterval` scheduler that ticks each tradable symbol on its own 15–60s schedule.

   `livePrice(symbol) = referencePrice(symbol) × multiplier(symbol)`, with no hidden offsets (Req 2.8).

2. **`AccountProvider`** — holds `purse: number`, `portfolio: PortfolioItem[]`, `tradeHistory: TradeRecord[]`. Every mutation goes through a pure function in `ledger.ts` that returns the next state; the provider persists that state to `localStorage` in a `useEffect` and hydrates once on mount (never during first render, per steering, to avoid hydration mismatch).

Because the app is a static export, all pages are client-rendered; the grid skeleton is in the initial HTML shell so content is meaningful within 3s on Fast 3G (Req 10.4).

### Spirit tick engine design

- **PRNG**: mulberry32, seeded from `crypto.getRandomValues` at session start; exposed as `createSpiritRng(seed)` so tests pass a fixed seed.
- **Per-symbol schedule**: at engine start, each tradable symbol gets a next-tick delay drawn uniformly from [15s, 60s]. After each tick, a new delay is drawn. The scheduler coalesces into one `setInterval(1000)` that checks due symbols, avoiding 40 parallel timers.
- **Step function** (pure): `nextMultiplier(m, rng)`:
  1. `delta = (rng() - 0.5) × 0.10` — a walk step of at most ±5%,
  2. `m' = m + delta`,
  3. clamp `m'` to `[0.5, 2.0]` (Req 2.4),
  4. return `m'`.
- **Clamp math**: `clamp(x, 0.5, 2.0) = Math.min(2.0, Math.max(0.5, x))`, applied to the multiplier, guaranteeing `Live_Price ∈ [0.5, 2.0] × Reference_Price`.
- Multipliers start at `1.0`, so initial Live_Price equals Reference_Price.
- The engine is paused when `document.visibilityState === 'hidden'` (battery/perf courtesy) and resumed on visibility.

### Ledger design

All money is `number` gold crowns (1:1 USD); all quantities `number` kg. Pure functions in `src/lib/ledger.ts`:

- `executeBuy(state, symbol, qtyKg, price): TradeResult | LedgerError`
  - total `= qty × price`, fee `= total × 0.005`, debit `= total + fee`;
  - rejects with `InsufficientCrowns` if `debit > purse`;
  - new avg cost = `(oldQty × oldAvg + qty × price) / (oldQty + qty)`;
  - appends `TradeRecord`.
- `executeSell(state, symbol, qtyKg, price)`
  - rejects with `InsufficientHoldings` if `qty > heldQty`;
  - credit `= total − fee` added to purse; realised P&L recorded on the trade record as `(price − avgCost) × qty − fee`;
  - removes the holding when quantity reaches 0.
- `portfolioValue(portfolio, livePrices)` = Σ `qty × livePrice`.
- `unrealisedPnl(item, livePrice)` = `(livePrice − avgCost) × qty`.
- The provider disables the confirm button (Req 3.6/3.7) by calling pure validators `validateBuy` / `validateSell` that return the error kind for display, so button logic is also testable.

Rounding: currency is computed and stored at full float precision; rounding to 2dp happens only in `format.ts` at display time, avoiding cumulative rounding drift in the ledger.

## Components and Interfaces

### `src/lib/types.ts`

```ts
export interface PriceRecord {
  symbol: string;          // e.g. "Au" or "Qz" (mineral)
  name: string;
  priceUsdPerKg: number;   // Reference_Price
  source: 'USGS MCS 2026' | 'World Bank Pink Sheet';
  asOf: string;            // ISO date
  vialColor: string;       // hex, liquid fill
  kind: 'element' | 'mineral';
}

export interface ElementInfo {
  number: number;          // 1–118
  symbol: string;
  name: string;
  group: number; period: number;
  uses: string;            // ≤ 80 words
  tradable: boolean;
  corkReason?: string;     // shown in tooltip when !tradable
  vialColor: string;
}

export interface PortfolioItem {
  symbol: string;
  qtyKg: number;
  avgCostPerKg: number;   // gold crowns / kg
}

export interface TradeRecord {
  id: string;
  timestamp: number;      // epoch ms
  symbol: string;
  action: 'buy' | 'sell';
  qtyKg: number;
  pricePerKg: number;      // Live_Price at execution
  fee: number;            // gold crowns
  netCrowns: number;      // purse delta (negative for buys)
  realisedPnl?: number;   // sells only
}

export interface AccountState {
  purse: number;
  portfolio: PortfolioItem[];
  tradeHistory: TradeRecord[];
}
```

### Key component props

- `VialGrid({ elements, prices, livePrices, onOpen })` — renders 18×7 + 2 f-block rows; owns roving arrow-key focus; `role="grid"`, cells `role="gridcell"`.
- `Vial({ element, livePrice, focused, onOpen })` — tradable: liquid fill + glow + `◈ X.XX / kg` + simulated-market label adjacent; corked: dim, cork icon, tooltip on hover/focus (Req 1.2–1.5).
- `ElementDrawer({ element, price, history, onTrade, onClose, returnFocusRef })` — `role="dialog"`, `aria-modal="true"`, focus trap, Escape close, 200–300ms slide, suppressed under reduced motion (Req 5.4–5.7).
- `PriceChart({ history, symbol })` — inline SVG polyline; x = time (session), y = crowns/kg; axis labels as SVG `<text>`; `<title>` for a11y.
- `TradeForm({ price, purse, holding, onTrade })` — buy/sell toggle, kg input, live fee preview (`fee = qty × price × 0.005`), confirm disabled with reason message per Req 3.6/3.7.
- `SoundToggle` — off by default, `aria-pressed`; Web Audio API generates an ambient drone procedurally (two detuned oscillators + low-pass filtered noise), volume capped 0.5; no audio files needed.
- `Disclaimer` — persistent footer (Req 7.1); simulated-market label italic/distinct colour (Req 7.4).

### Accessibility strategy

- Contrast: palette anchored on `#1a1008` background; all text/token colours verified ≥ 4.5:1 (a `contrast-ratio` check script or manual matrix documented in the credits page).
- Keyboard: grid is one Tab stop; arrows move cell focus; Enter/Space opens drawer. Drawer traps focus, Escape closes, focus returns to the triggering vial.
- ARIA: `role="grid"`/`gridcell`, `role="dialog"` + `aria-modal`, `aria-pressed` on sound toggle, `aria-live="polite"` announcement region fed by `useTradeAnnouncer`.
- `prefers-reduced-motion: reduce` via a Tailwind `motion-reduce:` variant kills all keyframes (bubbling, flicker, slide) and substitutes static styles.
- Focus indicators: 2px outline with AA-compliant colour.

## Data Models

### `src/data/prices.json`

Array of `PriceRecord` (25–40 entries), one per Tradable_Vial. Minerals occupy the grid cell of their dominant element (e.g. quartz → Si slot) with `kind: "mineral"` and a distinct vial colour.

### `src/data/elements.json`

Array of 118 `ElementInfo` entries, including `corkReason` for non-tradables (e.g. "no commercial market", "radioactive — sealed for safety").

### `localStorage` schema (namespaced `alembic-exchange:*`, versioned)

```
alembic-exchange:v1:account  → AccountState (purse, portfolio, tradeHistory)
```

- One key (not three) so the purse/portfolio/history can never disagree about a transaction — atomic per-trade writes.
- Version prefix enables future migrations and lets the loader reject unknown versions.
- Price/multiplier state is deliberately NOT persisted (Req 2.6).
- Corrupt or unavailable storage → in-memory fallback with a visible warning (Req 4.7).

### Persistence round-trip

`storage.ts` exposes `saveAccount(state)`, `loadAccount(): AccountState | null` (returns default purse 10,000, empty portfolio on first visit, Req 3.1), and `resetAccount()`. All JSON encode/decode through a single pair of functions so the round-trip property can be tested.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

This section covers the pure-logic layer: price math (`spiritTick.ts`), ledger math (`ledger.ts`), storage round-trips (`storage.ts`), and formatting (`format.ts`). UI rendering requirements are verified by example-based integration tests (see Testing Strategy).

**Property reflection:** Requirements 3.3 and 3.4 (buy debit and sell credit) together imply a combined conservation invariant, so they are consolidated into Property 5 (Ledger Conservation) rather than duplicated. Requirements 4.2 (per-item P&L) and 4.3 (portfolio total P&L) are both tested, since total P&L being the sum of item P&Ls is a distinct additivity property. Req 2.4 (clamp bounds) and Req 2.8 (deterministic live price) test orthogonal aspects of the price engine, so both are retained.

---

### Property 1: Spirit tick clamp bounds

*For any* reference price `p > 0` and any sequence of random walk steps, the resulting `Live_Price` must remain within `[0.5 × p, 2.0 × p]` (i.e., the multiplier is always in `[0.5, 2.0]`).

**Validates: Requirements 2.4**

---

### Property 2: Live price determinism

*For any* reference price `p > 0` and any multiplier `m ∈ [0.5, 2.0]`, `livePrice(p, m) = p × m` exactly, with no additional offsets or adjustments.

**Validates: Requirements 2.8**

---

### Property 3: Transaction fee formula

*For any* trade quantity `q > 0` kg and price per kg `p > 0`, the computed fee must equal exactly `q × p × 0.005`.

**Validates: Requirements 3.5**

---

### Property 4: Weighted average cost correctness

*For any* existing holding `(qty₀, avgCost₀)` and a valid buy of quantity `q` at price `p`, the new average cost must equal `(qty₀ × avgCost₀ + q × p) / (qty₀ + q)`.

**Validates: Requirements 3.3**

---

### Property 5: Ledger conservation on buy and sell

*For any* valid buy of quantity `q` at price `p` against an account with sufficient purse: the purse decreases by exactly `q × p × 1.005` and the portfolio quantity for that element increases by exactly `q`. Symmetrically, *for any* valid sell: the purse increases by exactly `q × p × 0.995` and the portfolio quantity decreases by exactly `q` (or the holding is removed if quantity reaches 0).

**Validates: Requirements 3.3, 3.4**

---

### Property 6: Insufficient balance rejection

*For any* account state where `q × p × 1.005 > purse`, `executeBuy` must return a `LedgerError` of kind `InsufficientCrowns` and leave the account state unchanged. *For any* account state where `q > heldQty`, `executeSell` must return a `LedgerError` of kind `InsufficientHoldings` and leave the account state unchanged.

**Validates: Requirements 3.6, 3.7**

---

### Property 7: Account persistence round-trip

*For any* `AccountState` value, `loadAccount(saveAccount(state))` must produce a state equal to the original (purse, portfolio items in same order, trade history records identical).

**Validates: Requirements 3.8**

---

### Property 8: Per-item unrealised P&L formula

*For any* `PortfolioItem` with `qtyKg` and `avgCostPerKg`, and *any* `livePrice ≥ 0`, `unrealisedPnl(item, livePrice) = (livePrice − avgCostPerKg) × qtyKg`.

**Validates: Requirements 4.2**

---

### Property 9: Portfolio P&L additivity

*For any* portfolio of `PortfolioItem[]` and corresponding `livePrices`, the total unrealised P&L equals the sum of `unrealisedPnl(item, livePrice)` for each item in the portfolio.

**Validates: Requirements 4.3**

---

### Property 10: Trade history reverse-chronological order

*For any* `TradeRecord[]`, after a `sortDescByTimestamp` operation, every adjacent pair `(r_i, r_{i+1})` satisfies `r_i.timestamp ≥ r_{i+1}.timestamp`.

**Validates: Requirements 4.4**

---

### Property 11: Trade history filter soundness

*For any* `TradeRecord[]` and *any* non-empty filter string `s`, every record returned by `filterBySymbol(records, s)` has a `symbol` that contains `s` (case-insensitive), and no record whose `symbol` does not contain `s` appears in the result.

**Validates: Requirements 4.5**

---

### Property 12: Price display format round-trip

*For any* `price ≥ 0`, the output of `formatLivePrice(price)` starts with `"◈"`, contains the numeric value formatted to exactly 2 decimal places, and ends with `"/ kg"`. Parsing the numeric portion back to a float must equal `Math.round(price × 100) / 100`.

**Validates: Requirements 1.5, 3.2**

---

### Property 13: Tooltip content equals cork reason

*For any* `CorkedVial` with a non-empty `corkReason` string, rendering the vial's tooltip under hover/focus state produces a string that exactly contains `corkReason`.

**Validates: Requirements 1.4**

---

## Error Handling

| Error condition | Detection | Behaviour |
|---|---|---|
| `prices.json` fails to load | `fetch` / static import error | Error state shown; all trading UI disabled; retry hint displayed (Req 2.7) |
| `localStorage` unavailable or JSON corrupt | `try/catch` around parse; `StorageError` returned from `loadAccount` | Warning banner shown; `AccountState` defaults (purse 10k, empty portfolio) used for session; writes silently dropped (Req 4.7) |
| `localStorage` write fails (quota) | `try/catch` around `localStorage.setItem` | Warning shown; in-memory state continues; user informed persistence may be lost |
| Buy with insufficient purse | `validateBuy` returns `InsufficientCrowns` | Confirm button disabled; error message displayed (Req 3.6) |
| Sell with insufficient holdings | `validateSell` returns `InsufficientHoldings` | Confirm button disabled; error message displayed (Req 3.7) |
| Reset account without confirmation | UI enforces confirmation dialog | No state change until dialog confirmed (Req 3.9) |
| Corrupted `AccountState` version | Version prefix mismatch in `loadAccount` | Treated same as corrupt state: in-memory default + warning |
| Spirit tick PRNG seed failure | `crypto.getRandomValues` unavailable | Fall back to `Date.now()` as seed; engine still starts |

All error paths are handled by returning typed error objects from pure functions rather than throwing, so error paths are covered by property tests in Property 6.

## Testing Strategy

### Unit / Property-Based Tests (Vitest + fast-check)

The pure modules in `src/lib/` are the primary target for property-based testing.

**Library**: `fast-check` (MIT, well-maintained, TypeScript-native). Each property test runs ≥ 100 iterations by default (`numRuns: 100`).

Each property test is tagged with a comment in the format:
`// Feature: alembic-exchange, Property N: <property text>`

| Test file | Properties covered |
|---|---|
| `src/lib/__tests__/spiritTick.test.ts` | Property 1, Property 2 |
| `src/lib/__tests__/ledger.test.ts` | Property 3, 4, 5, 6, 8, 9 |
| `src/lib/__tests__/storage.test.ts` | Property 7 |
| `src/lib/__tests__/format.test.ts` | Property 12 |
| `src/lib/__tests__/tradeHistory.test.ts` | Property 10, 11 |
| `src/components/__tests__/Vial.test.tsx` | Property 13 (example-based for tooltip content) |

**Generators** (fast-check arbitraries):
- `fcReferencePrice`: `fc.float({ min: 0.01, max: 1_000_000 })`
- `fcMultiplier`: `fc.float({ min: 0.5, max: 2.0 })`
- `fcQty`: `fc.float({ min: 0.001, max: 1_000 })`
- `fcAccountState`: composed from purse, array of portfolio items, array of trade records
- `fcTradeRecords`: array of `TradeRecord` with varying timestamps

Spirit tick properties use a fixed-seed `createSpiritRng(seed)` to make sequences deterministic per run; fast-check varies the seed across iterations.

### Unit Tests — specific examples and edge cases

- `spiritTick.ts`: multiplier starts at 1.0; tick sequence is reproducible with fixed seed; engine pauses on hidden visibility.
- `ledger.ts`: buy reduces purse by correct amount including fee (concrete example); sell removes holding at qty 0; reset returns default state.
- `storage.ts`: `loadAccount` on empty storage returns `{purse: 10000, portfolio: [], tradeHistory: []}`.
- `format.ts`: `formatPurse(10000)` = `"◈ 10,000.00"`, `formatLivePrice(1234.5)` = `"◈ 1,234.50 / kg"`.

### Integration Tests (Vitest + Testing Library)

- `VialGrid` renders 118 cells.
- Tradable vial has liquid-fill class; corked vial has cork class.
- Click on tradable vial opens `ElementDrawer`; Escape closes it; focus returns to vial.
- Arrow key navigation moves focus within grid.
- Buy flow end-to-end: open drawer → enter qty → preview fee → confirm → purse reduced, portfolio item added, trade record present.
- Reset account flow: confirm dialog → state wiped.
- Portfolio table: empty state renders correctly; P&L row present when items held.
- `PriceChart` renders SVG with at least two data points and labelled axes.

### Smoke Tests

- `next build` succeeds with no TypeScript errors.
- `prices.json` has 25–40 entries, each with `priceUsdPerKg`, `source`, `asOf`, `vialColor`.
- `elements.json` has exactly 118 entries.
- `.kiro/steering/product.md`, `tech.md`, `structure.md`, `prices-sources.md` all exist.
- `.kiro/hooks/lint-on-save.json`, `test-on-save.json`, `prices-source-sync.json`, `accessibility-reminder.json` all exist.

### Property Test Configuration

```ts
// vitest.config.ts — ensure fast-check is included
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
```

```ts
// Example property test pattern
import * as fc from 'fast-check';
import { clampMultiplier, livePrice } from '../spiritTick';

// Feature: alembic-exchange, Property 1: Spirit tick clamp bounds
test('multiplier always stays within [0.5, 2.0]', () => {
  fc.assert(
    fc.property(
      fc.float({ min: 0.01, max: 1_000_000, noNaN: true }), // referencePrice
      fc.array(fc.float({ min: -0.1, max: 0.1, noNaN: true }), { minLength: 1, maxLength: 500 }), // walk steps
      (ref, steps) => {
        let m = 1.0;
        for (const step of steps) {
          m = clampMultiplier(m + step);
        }
        return m >= 0.5 && m <= 2.0;
      }
    ),
    { numRuns: 200 }
  );
});

// Feature: alembic-exchange, Property 2: Live price determinism
test('livePrice(p, m) === p * m with no offsets', () => {
  fc.assert(
    fc.property(
      fc.float({ min: 0.01, max: 1_000_000, noNaN: true }),
      fc.float({ min: 0.5, max: 2.0, noNaN: true }),
      (p, m) => livePrice(p, m) === p * m
    ),
    { numRuns: 100 }
  );
});
```
