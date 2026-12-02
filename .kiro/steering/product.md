# Product Steering — Alembic Exchange

## Vision

Alembic Exchange is a haunted alchemist's market: a browser-based paper-trading app where the periodic table becomes a shelf of glowing glass vials, each filled with a bubbling coloured liquid representing a real commodity element or mineral. Users trade with fictional "gold crowns" (no real money) in an immersive Kiroween aesthetic.

## Site Map

- `/` — animated landing page that introduces the product: hero with CTAs, live stats strip, how it works, feature cards, live exchange preview, FAQ, final CTA.
- `/exchange` — the 118-vial shelf, element drawer and trade form (the app itself).
- `/portfolio` — holdings, P&L, trade history, reset.
- `/about` — credits and data sources (the contrast table is in README.md under "Accessibility").
- 404 — "This vial has evaporated".

## Contest Context

Built for **Kiroween 2026** (Costume Contest category). The app must be visually stunning *and* technically functional — a polished "costume" for a commodity trading app. The costume is a **spectral alchemist's apothecary**: a haunted Halloween lab re-lit in midnight navy and deep potion violet, with glowing ghostly-cyan, potion-violet and toxic-green accents, drifting fog, bubbling potion particles, glowing runes and periodic-table tiles that flicker in on scroll. Elegant and eye-catching, never harsh. The old brown/yellow candlelit palette is retired (see `.kiro/specs/spectral-redesign/`).

## Target Audience

- Developers and hobbyists who appreciate chemistry, commodity markets, and spooky aesthetics.
- Judges evaluating Kiroween entries for creativity and technical execution.
- Anyone curious about element/mineral commodity pricing.

## Core Constraints (non-negotiable)

- **No real money.** Gold crowns are purely fictional. No payment processing, no wallets.
- **No paid APIs.** All price data is bundled as static JSON from public-domain/CC BY 4.0 sources.
- **No backend database.** All state lives in `localStorage`. No server-side persistence.
- **No backend server.** The app is a static Next.js export or edge-only deployment on Vercel free tier.
- **Disclaimer always visible.** Every page shows the paper-trading disclaimer.

## Success Criteria

1. All 118 periodic table positions rendered as vials.
2. 25–40 Tradable_Vials with real reference prices.
3. Spirit_Tick engine running live in-session.
4. Full buy/sell/portfolio/trade-history flow working in localStorage.
5. Haunted UI passes WCAG AA contrast, keyboard navigation, and reduced-motion tests, with motion on every page (scroll reveals, hover lifts, page transitions, counters).
6. Deploys cleanly to Vercel free tier.
