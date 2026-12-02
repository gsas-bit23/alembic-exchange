# Implementation Plan: Spectral Apothecary Redesign

## Tasks

- [x] 1. Dependencies and tooling
  - Add `motion`, `@fontsource/inter`, `@fontsource/inter-tight`, `@fontsource/geist-mono`, `lucide-react`; add `@eslint/eslintrc` as a devDependency; delete `.eslintrc.json`
  - _Requirements: R1.4, R3.8, R5.3_
- [x] 2. Design system in `globals.css`
  - Spectral tokens, body gradient, custom utilities, haunted keyframes, reduced-motion block; remove `fonts.ts`, import fonts in `layout.tsx`
  - _Requirements: R1.1–R1.6, R3.7_
- [x] 3. Motion primitives
  - `PageTransition` + `app/template.tsx`, `Reveal`/`Stagger`, `CountUp`, `MotionLink`, `FlickerTiles`, `SpectralBackdrop`; `MotionConfig` in `Providers`
  - _Requirements: R3.1–R3.5, R3.7, R1.5_
- [x] 4. Shell: sticky glass `Header` with active pill, `SoundToggle`, footer in `Disclaimer`, banners
  - _Requirements: R3.6, R2.7_
- [x] 5. Landing page sections in `components/landing/`
  - Hero, LiveStatsStrip, HowItWorks, FeatureGrid, ExchangePreview, Faq, FinalCta; facts from `landingData.ts`
  - _Requirements: R2.1–R2.7_
- [x] 6. Move the shelf to `/exchange` (`ExchangeClient`) and restyle Vial, VialGrid, skeleton, ElementDrawer, TradeForm, PriceChart
  - _Requirements: R4.1, R5.1_
- [x] 7. Restyle `/portfolio`, `/about`, add 404 with `PageHeader`
  - _Requirements: R4.1, R4.2_
- [x] 8. Tests
  - [x] 8.1 Rewrite `theme.test.ts` and `a11y.contrast.test.ts` for the spectral palette
  - [x] 8.2 Update markup-dependent tests (header, footer, exchange, drawer, reset, hooks) and axe suite routes
  - [x] 8.3 Add `app/page.test.tsx` (landing, CountUp, 404) and the `vitest.setup.ts` IntersectionObserver stub
  - _Requirements: R5.1_
- [x] 9. Verify `npm test`, `tsc --noEmit`, `eslint .`, `next build` static export
  - _Requirements: R5.2_
- [x] 10. Update steering (`product.md`, `tech.md`, `structure.md`), the accessibility hook prompt and README
  - _Requirements: R5.4_
- [x] 11. Performance pass (R6)
  - [x] 11.1 Profile with CDP (4× CPU throttle), attribute paint/raster cost per suspect
  - [x] 11.2 Compositor-only CSS: `vial-glow`, `orb`, pre-softened fog, opacity-only runes, `tile-in`, fixed `body::before`, `glass-blur` cap
  - [x] 11.3 `usePauseOffscreen`, `useModalOpenFlag`, `PerfHints` + `data-particle="extra"`
  - [x] 11.4 Memoise tick-heavy trees (Vial/VialGrid, hero, preview, stats, CountUp, backdrop, tiles)
  - [x] 11.5 Transform-only header condense and FAQ; `lazy-section` + code-split below-fold sections
  - [x] 11.6 Tests: `motion/perf.test.tsx`, performance block in `theme.test.ts`, async landing tests
  - _Requirements: R6.1–R6.7_
