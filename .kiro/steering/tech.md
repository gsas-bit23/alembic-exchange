# Tech Steering — Alembic Exchange

## Stack

| Concern     | Choice                              |
|-------------|-------------------------------------|
| Framework   | Next.js 15.5 (App Router), static export (`output: 'export'` in `next.config.ts`) |
| Language    | TypeScript (strict mode)            |
| Styling     | Tailwind CSS v4, CSS-first: theme tokens, keyframes and custom `@utility` classes in `src/app/globals.css`. There is no `tailwind.config.ts`; PostCSS via `@tailwindcss/postcss` |
| Fonts       | Self-hosted via `@fontsource` (latin subsets imported in `src/app/layout.tsx`): Inter Tight → `font-display`, Inter → `font-sans`, Geist Mono → `font-mono` (numbers, prices). No `next/font/google`, no runtime font requests |
| Motion      | `motion` package (`motion/react`). Primitives in `src/components/motion/`; `<MotionConfig reducedMotion="user">` in `Providers.tsx` |
| Icons       | `lucide-react` (always `aria-hidden` next to visible text) |
| State       | React context (`MarketProvider`, `AccountProvider`) + `localStorage` persistence |
| Price data  | Static JSON (`src/data/prices.json`), validated by `parsePriceRecords` in `src/lib/pricesData.ts` |
| Sound       | Web Audio API drone (`src/lib/ambientAudio.ts`), no audio files |
| Charts      | Inline SVG (`PriceChart.tsx` + `src/lib/chartScale.ts`), no chart library |
| Linting     | ESLint 9 flat config `eslint.config.mjs` (next/core-web-vitals + next/typescript) loaded through `FlatCompat` from `@eslint/eslintrc` (a direct devDependency). There is no `.eslintrc.json` |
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
- **Focus outlines (Tailwind v4)**: use `focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent`. Include `outline-solid` explicitly; `outline-none` conflicts with the width utility in v4.

## Design System — "Spectral Apothecary"

Haunted alchemy for Kiroween, in midnight navy → deep potion violet with spectral accents. No brown or yellow: `theme.test.ts` fails on any `--color-*` with a saturated hue in 20°–65°.

| Token (`--color-*`) | Hex | Use |
|---|---|---|
| `ink` | `#060a1a` | Page background (midnight navy), `BASE_BG` in `src/lib/contrast.ts` |
| `surface` | `#0c0d26` | Cards, drawer, footer |
| `elevated` | `#130f33` | Nested panels, inputs, dialogs |
| `raised` | `#1c1442` | Deep violet: secondary buttons, selected chips |
| `fg` / `muted` / `faint` | `#f1ecff` / `#b9b2dc` / `#8f88bd` | Primary / secondary / caption text |
| `accent` / `accent-bright` | `#22d3ee` / `#67e8f9` | Ghostly cyan: prices, links, primary buttons, focus ring / hover |
| `spirit` | `#c084fc` | Potion violet: simulated-market label, gradient end, runes |
| `gain` | `#34d399` | Toxic green: gains, live dots |
| `loss` | `#fb7185` | Losses, errors, warnings |
| `on-accent` | `#050314` | Text on cyan/violet fills |
| `line` / `line-strong` / `glass` | — | Decorative borders and glass only, never text |

- Every text token must reach 4.5:1 on all four backgrounds (`BACKGROUNDS` in `contrast.ts`). Components may only colour text with these tokens (`a11y.contrast.test.ts` scans class strings). Translucent chips/tints are composited in that test; add a pair there when you introduce a new tinted surface.
- Body background: fixed gradient from `ink` (top) to deep violet (bottom), set in `@layer base`.
- Custom utilities: `container-page` (max 72rem, page gutter), `card-glass` (violet glass panel), `glass-blur` (capped backdrop blur), `border-gradient` (cyan → violet → green 1px border), `text-gradient` (cyan → violet text), `bg-grid` (arcane grid), `fog-layer` (fog clouds), `orb` (glowing orb), `vial-glow` / `glow-static` (flickering / static vial glow), `lazy-section` (content-visibility).
- CSS keyframes (`--animate-*`): `bubble`, `liquid`, `flicker` (opacity of the `vial-glow` layer, ≥3 steps), `tile-in` (tile band), `fog`, `drift` (orbs), `float` (hero vials), `rise` (potion bubbles), `rune` (opacity; static drop-shadow), `sheen` (gradient pan), `ping-soft`.
- Decorative scenes: `SpectralBackdrop` (`hero` | `page` variants; fog, orbs, bubbles, SVG runes, all `aria-hidden`) and `FlickerTiles` (tiles flicker in on scroll).
- Vial contents: every tradable vial draws its real substance through `VialContents`, driven by the appearance map in `src/lib/vialAppearance.ts` (state, deep/base/highlight colours, 1–2 effects, fill level; `accent` = the element's `vialColor`). Adding a tradable element requires a map entry (tests fail otherwise). Sizes: `cell` (shelf), `preview`, `hero` animate; `tile` is a static swatch; `mini` (portfolio) animates without particles. Effects use the `--animate-fx-*` keyframes (transform/opacity only). Particles beyond the base count carry `data-particle="extra"`; liquids slosh and solids settle on `group-hover`, so the vial container needs the `group` class. Label chips stay `bg-ink/70`–`/80`; `a11y.contrast.test.ts` checks them over every map colour and white.
- Logo: `RuneSigil` (alchemical gold sign in a rune ring, cyan → violet). Pass `size`; it picks `simple` (<32px), `compact` (32–63px) or `detailed` (≥64px) geometry from `src/lib/runeSigil.ts`. `animated` (header only) spins the ring layer (`sigil-spin`, 48s) and pulses the glow layer (`sigil-pulse`). Decorative by default; pass `title` when it stands alone. After changing the geometry, rerun `node scripts/generate-brand-assets.mjs` (the `icon.svg` sync test fails otherwise).
- Shapes: `rounded-xl` controls, `rounded-2xl` cards, `rounded-3xl` showcase frames; pill nav and chips.

## Motion Conventions

- Primitives (`src/components/motion/`): `PageTransition` (via `src/app/template.tsx`, enter on every route), `Reveal` / `Stagger` / `StaggerItem` (scroll reveal, `once: true`), `CountUp` (counts on first view; final value in an sr-only copy), `MotionLink` (CTA with spring hover lift), `FlickerTiles`, `SpectralBackdrop`. Easing: `EASE_OUT` and `HOVER_SPRING` in `easing.ts`.
- Header: sticky glass, condenses and darkens after 12px scroll (`useScroll`), active route pill animates with `layoutId`, `aria-current="page"`.
- Reduced motion, three layers: `MotionConfig reducedMotion="user"`; `useReducedMotion()` in primitives sets `initial={false}`; every class string with `animate-*` carries `motion-reduce:animate-none | glow-static | hidden` and every `transition*` class string carries `motion-reduce:transition-none` (`a11y.motion.test.ts`). The global media block in `globals.css` zeroes all CSS animation and transition.
- Never put a CSS `filter`, `transform` that persists, or `backdrop-filter` on an ancestor of the fixed drawer or reset dialog: it re-anchors `position: fixed`.
- Avoid the bare words `transition` / `animate-x` inside prose string literals; the motion audit scans every string literal in `.tsx` files.
- Decorative layouts are deterministic (no `Math.random` in render) to keep SSR and hydration identical.

## Accessibility Requirements

- Minimum 4.5:1 text contrast (WCAG AA) on every background token (`#060a1a` … `#1c1442`, `BACKGROUNDS` in `src/lib/contrast.ts`); check text colours with `contrastRatio`.
- `prefers-reduced-motion: reduce` disables all keyframe animations and CSS transitions (single media block in `globals.css`) and all JS motion (see Motion Conventions).
- Vial grid: `role="grid"` / `role="gridcell"`, arrow-key navigation (`src/lib/gridLayout.ts`).
- Element drawer: `role="dialog"`, `aria-modal="true"`, focus trap, Escape to close, focus returned to trigger.
- `aria-live="polite"` for trade confirmations; sound toggle uses `aria-pressed`.

## Testing Strategy

- **Run**: `npm test` or `./node_modules/.bin/vitest --run`. Tests match `src/**/*.test.{ts,tsx}`, colocated with source (`*.test.ts[x]`, `*.property.test.ts`, `*.smoke.test.ts`); a11y suites at `src/a11y*.test.ts[x]`.
- **Assertions**: jest-dom matchers are not registered. Use plain Vitest assertions, e.g. `expect(el.getAttribute('aria-pressed')).toBe('true')`, not `toHaveAttribute`.
- **Setup**: `vitest.setup.ts` only stubs `IntersectionObserver` (jsdom lacks it) so motion's `whileInView` / `useInView` settle immediately as on-screen.
- **Unit**: Spirit_Tick maths (clamping, determinism), market scheduling, ledger buy/sell/average cost/P&L, fee application, price-data validation, grid layout, chart scaling.
- **Property-based (fast-check)**: storage `parse(format(state)) == state`; `multiplier × reference == live`; ledger invariants; trade-history ordering/filtering.
- **Integration (Testing Library)**: landing sections/CTAs/FAQ (`src/app/page.test.tsx`), exchange grid renders 118 cells, drawer opens/closes, buy flow end-to-end, reset-account flow, providers, header active route.
- **Accessibility**: axe-core scan of landing, exchange (+ drawer), portfolio (+ dialog), about and 404; contrast matrix; palette/no-brown and reduced-motion CSS checks (`theme.test.ts`, `a11y.motion.test.ts`).
- **Smoke**: `vercel.json`/`package.json` deploy config, hook JSON files, no outbound network calls / `use server` / `process.env` in `src`.

## Performance

- Target Lighthouse ≥ 80, and 60fps on mid-range laptops and phones (profiled with Chrome at 4× CPU throttle).
- **Animate only `transform` and `opacity`** in keyframes (`theme.test.ts` enforces it; `sheen`'s background-position is the one exception). Glows that pulse use a static shadow on a layer whose opacity animates (`vial-glow`'s `::after`), never an animated `box-shadow` or `filter`.
- **No `filter: blur()`** on decorative layers: orbs use the `orb` utility (radial gradient, colour via `--orb`) and fog is a pre-softened `fog-layer`. Backdrop blur only through `glass-blur` (8px cap, off on low-power devices); `card-glass` itself has no backdrop-filter.
- **No `background-attachment: fixed`**: the page gradient is a fixed `body::before` layer.
- **Pause what nobody sees**: wrap animated scenes with `usePauseOffscreen` (one IntersectionObserver per scene, sets `data-offscreen`); call `useModalOpenFlag(open)` in any modal so the page behind it pauses (`html[data-modal-open]`).
- **Particles**: mark optional ones `data-particle="extra"`; they hide below 40rem and on `html[data-lowpower]` (set by `PerfHints` for ≤4 cores, ≤4 GB memory or Save-Data).
- **`will-change: transform`** only on a few large, always-moving layers (orbs, fog, hero vials, the preview frame), never on per-cell elements.
- **Ticks re-render leaves only**: components that read `useMarket()` should be the small leaves that show live data (`HeroPrice`, `LivePrice`, `TickCount`, `FocusLive`); scenes and lists around them are `memo`'d. `Vial` is `memo`'d and `VialGrid` passes it stable ref/focus/style props, so a tick re-renders only the vials whose price moved. Counters write digits to the DOM directly (`CountUp`).
- **Lazy below the fold**: landing sections use `lazy-section` (`content-visibility: auto`), and `ExchangePreview`, `Faq`, `FinalCta` are code-split via `landing/BelowFold.tsx` (`next/dynamic`, still server-rendered). Tests must `await` them (`findBy…`).
- **LCP-safe first paint**: text is never server-rendered at opacity 0. `PageTransition` is static on the first route of a visit (only client navigations fade); hero and `PageHeader` headings, leads and CTAs are plain elements (only eyebrow pills and decorative scenes animate in); `Reveal`/`Stagger` render visible and hide only content that an IntersectionObserver reports below the viewport, then reveal it on scroll. Never read layout (`getBoundingClientRect`) during hydration. `src/app/lcp.test.tsx` checks the server HTML.
- **Lazy vial contents**: `VialContents` renders a one-element static swatch (`swatchStyle`) until `useNearViewport` (one shared IntersectionObserver, 200px margin) reports the vial near; then the animated layers mount once. Tiles always use the swatch.
- **Label-in-name**: an `aria-label` must contain the visible text in order (Lighthouse runs axe's `label-content-name-mismatch`, which jsdom cannot evaluate). Separate adjacent visible text runs with a `{' '}` text node so they don't merge ("1 H", not "1H").
- **No layout animation**: no `height: auto`/padding transitions. The FAQ fades its panel and glides siblings with `layout="position"`; the header condenses with transforms.
- No images, video or GIFs: backdrops are CSS gradients and inline SVG; infinite loops are CSS keyframes, motion/react handles entrances and interaction only.
- Fonts self-hosted via `@fontsource` latin subsets (`font-display: swap`), only the weights in `layout.tsx`.
