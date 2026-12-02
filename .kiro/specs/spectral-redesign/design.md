# Design Document: Spectral Apothecary Redesign

## Overview

A token-level re-theme plus a new landing page and a small set of motion primitives. Business logic (`src/lib/*`, providers) is unchanged. The vial shelf moves to `/exchange` so `/` can introduce the product.

## Routes

| Route | File | Content |
|---|---|---|
| `/` | `app/page.tsx` | Hero → LiveStatsStrip → HowItWorks → FeatureGrid → ExchangePreview → Faq → FinalCta |
| `/exchange` | `app/exchange/page.tsx` | PageHeader + ExchangeClient (grid, drawer, satchel summary) |
| `/portfolio` | `app/portfolio/page.tsx` | PageHeader + PortfolioClient |
| `/about` | `app/about/page.tsx` | PageHeader + revealed glass sections |
| 404 | `app/not-found.tsx` | PageHeader "This vial has evaporated." + CTAs |

`app/template.tsx` wraps every route in `PageTransition` (enter only; App Router has no exit hook for static export).

## Design tokens (`src/app/globals.css`)

Backgrounds: `ink #060a1a`, `surface #0c0d26`, `elevated #130f33`, `raised #1c1442`.
Text: `fg #f1ecff`, `muted #b9b2dc`, `faint #8f88bd`, `accent #22d3ee`, `accent-bright #67e8f9`, `spirit #c084fc`, `gain #34d399`, `loss #fb7185`, `on-accent #050314` (on bright fills).
Decorative: `line`, `line-strong`, `glass`.

Worst-case text contrast (on `raised`): faint 5.23:1, the lowest of any token. Primary button text: 11.29:1.

Custom `@utility` classes: `container-page`, `card-glass`, `border-gradient`, `text-gradient`, `bg-grid`, `fog-layer`, `glow-static`.

Keyframes: `bubble`, `liquid`, `flicker` (vial glow; box-shadow only so text contrast is constant), `fog`, `drift`, `float`, `rise`, `rune`, `sheen`, `ping-soft`.

## Motion primitives (`src/components/motion/`)

| Component | Role |
|---|---|
| `PageTransition` | Opacity + 12px rise on route enter. No CSS filter (would re-anchor fixed drawer/dialog). |
| `Reveal`, `Stagger`, `StaggerItem` | `whileInView` reveals, `once: true`, staggered variants |
| `CountUp` | `useInView` + `animate()`; visual digits `aria-hidden`, sr-only final value |
| `MotionLink` | `motion.create(Link)` CTA, spring lift on hover/tap |
| `FlickerTiles` | Element tiles whose opacity flickers (0 → .9 → .25 → 1 → .6 → 1) on first view |
| `SpectralBackdrop` / `Rune` | aria-hidden fog, orbs, rising bubbles, SVG alchemical runes; deterministic layout |

Reduced motion is enforced three ways: `MotionConfig reducedMotion="user"`, `useReducedMotion()` → `initial={false}` in primitives, and `motion-reduce:` classes plus the global CSS media block.

## Header

Client component. `useScroll` + `useMotionValueEvent` set `data-scrolled` after 12px; classes switch padding, background opacity, border and shadow. Active link: `usePathname()` with trailing-slash normalisation, `aria-current="page"`, shared `layoutId` pill.

## Footer

`Disclaimer.tsx` becomes the site footer (`role="contentinfo"`): brand, two labelled nav lists, data credit line, and the unchanged disclaimer text in `data-testid="disclaimer"`.

## Testing strategy changes

- `theme.test.ts`: new tokens, AA on all four backgrounds, accent hexes, no-brown hue rule, haunted animations, `@fontsource` fonts.
- `a11y.contrast.test.ts`: composites glass, card-glass, tints, chips over every vial colour (shelf, preview, hero), gradient stops, primary button text.
- `a11y.test.tsx`: axe on landing, exchange (+drawer), portfolio (+dialog), about, 404; keyboard buy flow on `/exchange`.
- `app/page.test.tsx`: hero CTAs, section order, stats from data, live preview, FAQ disclosure, CountUp sr-only value, 404 links.
- `vitest.setup.ts`: `IntersectionObserver` stub that reports elements as intersecting.

## Decisions

- **Landing at `/`, shelf at `/exchange`** rather than a landing section above the grid: gives the hero full height and keeps the exchange focused. Trade-off: one more click to trade; mitigated by CTAs in the hero, preview and final CTA, and the Exchange nav link.
- **Flicker kept, opacity dropped**: the vial flicker animates box-shadow only, so text never dims below its checked contrast (the old 0.78 opacity step is gone).
- **lucide-react** for icons, matching ChainSeek, instead of hand-drawn SVGs; runes stay inline SVG because Unicode alchemical glyphs lack font coverage.
