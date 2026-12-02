# Structure Steering — Alembic Exchange

## Directory Layout

```
alembic-exchange/
├── .kiro/
│   ├── hooks/                    # Agent hooks: accessibility-reminder, lint-on-save,
│   │                             #   prices-source-sync, test-on-save (.json)
│   ├── specs/alembic-exchange/   # Original spec (requirements, design, tasks)
│   ├── specs/spectral-redesign/  # Redesign spec: landing page, design system, motion
│   └── steering/                 # These files
├── src/
│   ├── app/                      # Next.js App Router (static export)
│   │   ├── layout.tsx            # Root layout: @fontsource imports, Providers, Header,
│   │   │                         #   SoundToggle, StorageWarningBanner, prices error, footer
│   │   ├── template.tsx          # Wraps every route in PageTransition
│   │   ├── globals.css           # Tailwind v4 import, @theme tokens, keyframes, @utility
│   │   │                         #   classes, reduced-motion block (design system)
│   │   ├── page.tsx              # Landing page (components/landing/*)
│   │   ├── page.test.tsx         # Landing, CountUp, 404 tests
│   │   ├── exchange/page.tsx     # → ExchangeClient (vial grid + drawer + summary)
│   │   ├── portfolio/page.tsx    # → PortfolioClient (holdings, trade history, reset)
│   │   ├── about/page.tsx        # Credits, data sources, disclaimers
│   │   ├── not-found.tsx         # 404 ("This vial has evaporated")
│   │   ├── icon.svg, icon1.png,  # Favicon (SVG + 32px PNG fallback), apple-icon (180px),
│   │   │   apple-icon.png,       #   OG card + alt text. Generated: do not edit by hand,
│   │   │   opengraph-image.*     #   run `node scripts/generate-brand-assets.mjs`
│   │   └── theme.test.ts         # Palette, no-brown, animations, fonts
│   ├── components/
│   │   ├── providers/
│   │   │   ├── Providers.tsx     # MotionConfig + MarketProvider + AccountProvider
│   │   │   ├── MarketProvider.tsx  # Spirit_Tick session: seeded PRNG, live prices, history
│   │   │   └── AccountProvider.tsx # Purse/portfolio/history state + localStorage sync
│   │   ├── motion/               # PageTransition, Reveal/Stagger, CountUp, MotionLink,
│   │   │                         #   FlickerTiles, SpectralBackdrop (+ Rune), easing.ts,
│   │   │                         #   usePauseOffscreen, useModalOpenFlag, PerfHints, perf.test
│   │   ├── landing/              # Hero, LiveStatsStrip, HowItWorks, FeatureGrid,
│   │   │                         #   ExchangePreview, Faq, FinalCta, landingData.ts,
│   │   │                         #   BelowFold.tsx (code-split below-fold sections)
│   │   ├── RuneSigil.tsx         # Rune Sigil logo (inline SVG; animated ring in header)
│   │   ├── VialContents.tsx      # Realistic per-element vial contents (all vial contexts)
│   │   ├── MiniVial.tsx          # Portfolio row thumbnail
│   │   ├── PageHeader.tsx        # Inner-page header band (eyebrow, gradient h1, lead)
│   │   ├── Header.tsx            # Sticky glass nav + active pill + purse balance
│   │   ├── ExchangeClient.tsx    # /exchange client shell (grid, drawer, summary)
│   │   ├── VialGrid.tsx          # 118-cell grid, role="grid"
│   │   ├── VialGridSkeleton.tsx  # Loading skeleton
│   │   ├── Vial.tsx              # Single vial, role="gridcell"
│   │   ├── ElementDrawer.tsx     # Detail panel, role="dialog"
│   │   ├── PriceChart.tsx        # Inline SVG line chart
│   │   ├── TradeForm.tsx         # Buy/sell quantity + fee preview + confirm
│   │   ├── SimulatedMarketLabel.tsx
│   │   ├── PortfolioClient.tsx   # Portfolio page client shell
│   │   ├── PortfolioSummary.tsx
│   │   ├── PortfolioTable.tsx
│   │   ├── TradeHistory.tsx      # Reverse-chronological log + element filter
│   │   ├── ResetAccountButton.tsx  # Confirm dialog before reset
│   │   ├── StorageWarningBanner.tsx
│   │   ├── PricesErrorState.tsx  # Shown when prices.json is invalid; trading disabled
│   │   ├── SoundToggle.tsx       # Web Audio ambient drone, off by default
│   │   ├── Disclaimer.tsx        # Site footer: brand, links, credits, disclaimer text
│   │   └── __tests__/            # Vial.test.tsx
│   ├── lib/
│   │   ├── types.ts              # Shared data types + PRICE_SOURCES
│   │   ├── spiritTick.ts         # Seeded PRNG, multiplier random walk + clamp, livePrice
│   │   ├── marketEngine.ts       # Tick scheduling (15–60 s), price history cap
│   │   ├── ledger.ts             # Buy/sell/validate, average cost, P&L, FEE_RATE, STARTING_PURSE
│   │   ├── storage.ts            # localStorage load/save/reset (single versioned key)
│   │   ├── tradeHistory.ts       # Sorting + filtering of trade records
│   │   ├── pricesData.ts         # prices.json validator (parsePriceRecords)
│   │   ├── gridLayout.ts         # Periodic-table positions + arrow-key navigation
│   │   ├── chartScale.ts         # Price chart scaling helpers
│   │   ├── format.ts             # Gold_Crown / kg / timestamp formatting
│   │   ├── contrast.ts           # WCAG contrast maths, BASE_BG, BACKGROUNDS
│   │   ├── credits.ts            # Attribution text, source summaries, contrast matrix (README table)
│   │   ├── runeSigil.ts          # Logo geometry (3 levels of detail) + standalone SVG
│   │   ├── vialAppearance.ts     # Appearance map: state, colours, effects for all 39 vials
│   │   ├── ambientAudio.ts       # Web Audio drone, volume cap 0.5
│   │   └── *.test.ts             # Colocated unit, *.property.test.ts, *.smoke.test.ts
│   ├── data/
│   │   ├── prices.json           # Reference_Price, source, as-of date, kind per tradable entry
│   │   └── elements.json         # 118 elements: number, symbol, name, group, period, uses,
│   │                             #   tradable, corkReason, vialColor
│   ├── types/global.d.ts         # `*.css` module declaration
│   └── a11y*.test.ts[x]          # axe, contrast and reduced-motion suites
├── scripts/generate-brand-assets.mjs  # Renders brand files from runeSigil.ts (headless Chrome)
├── eslint.config.mjs             # ESLint 9 flat config (FlatCompat via @eslint/eslintrc)
├── next.config.ts                # output: 'export'
├── postcss.config.mjs            # @tailwindcss/postcss (no tailwind.config.ts in v4)
├── tsconfig.json                 # strict, `@/` → src/
├── vitest.config.ts              # jsdom, globals, src/**/*.test.{ts,tsx}, setup file
├── vitest.setup.ts               # IntersectionObserver stub for motion in jsdom
├── vercel.json
└── README.md
```

There is no `public/` directory; favicon/audio assets are not used.

## Conventions for Adding/Updating Elements

- To add a tradable element: append an entry to `prices.json` with keys `symbol`, `name`, `priceUsdPerKg` (positive number), `source`, `asOf`, `vialColor` (hex) and `kind`. The matching element in `elements.json` gains `"tradable": true` and the same `vialColor`.
  - `source` must be exactly one of `PRICE_SOURCES`: `"USGS Mineral Commodity Summaries 2026"` or `"World Bank Pink Sheet"`.
  - `kind` is `"element"` or `"mineral"` (minerals occupy their dominant element's cell, e.g. Si = Quartz).
  - `parsePriceRecords` in `src/lib/pricesData.ts` rejects missing fields, unknown sources, bad `kind` and duplicate symbols; a rejected file disables trading.
- To cork a vial: remove from `prices.json` and set `"tradable": false` plus a `"corkReason"` in `elements.json`.
- Keep 25–40 tradable vials at any time; never all 118.
- After editing `prices.json`, update `.kiro/steering/prices-sources.md` (the `prices-source-sync` hook reminds the agent).

## Hooks

- Files in `.kiro/hooks/*.json` use the schema `{ "version": "v1", "hooks": [{ name, description, trigger, matcher, action }] }`, where `action` is `{ "type": "command", "command" }` or `{ "type": "agent", "prompt" }`. `src/lib/hooks.smoke.test.ts` checks them.

## Vercel

- `vercel.json`: `"framework": null`, `"buildCommand": "next build"`, `"outputDirectory": "out"`, `"cleanUrls": true`. No env vars required for MVP.
