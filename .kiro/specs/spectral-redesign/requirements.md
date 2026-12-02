# Requirements Document: Spectral Apothecary Redesign

## Introduction

Owner feedback: the dark brown + yellow candlelit theme is unpleasant to look at. This redesign turns Alembic Exchange into a fully animated, motion-designed website at the quality of the owner's ChainSeek project, while keeping the Kiroween Costume Contest identity: a haunted alchemy / Halloween lab, made elegant instead of brown/yellow. All behaviour from `.kiro/specs/alembic-exchange/` is preserved; this spec supersedes its Requirement 6.1 (palette), 6.3 (candlelight flicker) and 6.4 (Cinzel font) only where stated.

## Glossary

- **Spectral palette**: midnight navy → deep potion violet backgrounds with ghostly cyan (#22D3EE), potion violet (#C084FC) and toxic green (#34D399) accents.
- **Landing page**: the new `/` route that introduces the product.
- **Exchange**: the vial shelf, element drawer and trade form, moved from `/` to `/exchange`.
- **Motion primitive**: a reusable component in `src/components/motion/`.

## Requirements

### Requirement R1: Spectral visual theme

**User Story:** As a visitor, I want a beautiful, comfortable haunted-lab look, so that the site is eye-catching without hurting my eyes.

#### Acceptance Criteria

1. THE App SHALL use midnight navy (#060a1a) as the base background, with surfaces stepping toward deep violet (#0c0d26, #130f33, #1c1442) and a page gradient that fades from navy into violet.
2. THE App SHALL use ghostly cyan #22D3EE as the primary accent, potion violet #C084FC as the secondary accent and toxic green #34D399 for gains and live indicators, plus a cyan → violet gradient for highlighted headline text.
3. EVERY text colour token SHALL reach at least 4.5:1 contrast against every background token (WCAG AA), including text on translucent chips, tints and glass panels.
4. THE App SHALL use Inter Tight for display text, Inter for body text and Geist Mono for numbers and prices, self-hosted via `@fontsource` with no runtime font requests.
5. THE App SHALL keep a haunted alchemy / Halloween feel through animated drifting fog, bubbling potion particles, glowing alchemical runes, glowing orbs and periodic-table tiles that flicker in on scroll; the effects SHALL be soft, never harsh.
6. THE theme SHALL contain no brown or yellow colour tokens (no saturated hue between 20° and 65°).

### Requirement R2: Landing page

**User Story:** As a first-time visitor, I want a clear introduction to what Alembic Exchange is, so that I understand it and want to try it.

#### Acceptance Criteria

1. THE `/` route SHALL show an animated hero with a headline naming the product, a sub-headline explaining it, a primary CTA to `/exchange`, a secondary CTA to the How it works section, and an animated background (fog, orbs, rising bubbles, runes) with floating live-priced vials.
2. THE landing page SHALL show a stats strip whose numbers (elements, tradable vials, starting purse, fee) count up on first view and are derived from bundled data, plus a live spirit-tick counter.
3. THE landing page SHALL show a "How it works" section with four numbered steps.
4. THE landing page SHALL show a feature cards grid.
5. THE landing page SHALL show a live preview of the exchange UI fed by the real market state, and a band of every tradable element's tile.
6. THE landing page SHALL show an FAQ built from accessible disclosure buttons (`aria-expanded`, `aria-controls`).
7. THE landing page SHALL end with a strong final CTA, followed by the site footer containing navigation, data credits and the disclaimer.

### Requirement R3: Motion

**User Story:** As a visitor, I want tasteful motion everywhere, so that the site feels alive and polished.

#### Acceptance Criteria

1. Sections SHALL reveal on scroll (fade + rise), once per page view.
2. Groups of cards, steps and FAQ items SHALL reveal with staggered children.
3. Cards and buttons SHALL lift and glow on hover.
4. Stats SHALL use animated number counters; screen readers SHALL always receive the final value.
5. Every route change SHALL play a page enter transition.
6. THE header SHALL be sticky and glassy, SHALL condense with a stronger background once the page is scrolled, and SHALL mark the current route with an animated pill and `aria-current="page"`.
7. WHILE Reduced_Motion is active, THE App SHALL disable all CSS keyframe animations and transitions and all JS-driven motion, showing final states immediately.
8. Animation SHALL use the `motion` package (`motion/react`) for entrances and interaction and CSS keyframes for ambient loops.

### Requirement R4: Consistent inner pages

**User Story:** As a user, I want every page to feel like the same site.

#### Acceptance Criteria

1. `/exchange`, `/portfolio`, `/about` and the 404 page SHALL use the same tokens, header band (`PageHeader`), glass cards and buttons.
2. THE 404 page SHALL offer links to `/exchange` and `/`.

### Requirement R5: Preserved functionality and delivery

#### Acceptance Criteria

1. All behaviour of the original spec (grid, drawer, trading, portfolio, history, reset, storage, sound, disclaimer, credits, accessibility) SHALL keep working; tests change only where markup or palette legitimately changed.
2. `next build` SHALL produce a static export in `out/` including `exchange.html` and `404.html`.
3. THE repository SHALL no longer contain `.eslintrc.json`; `@eslint/eslintrc` SHALL be a direct devDependency because `eslint.config.mjs` imports it.
4. Steering files SHALL document the new design system and motion conventions.

### Requirement R6: Smooth performance

**User Story:** As a visitor on a mid-range laptop or phone, I want the haunted effects to stay smooth, so the site never feels laggy.

#### Acceptance Criteria

1. THE App SHALL hold ~60fps while idle and while scrolling on every page, including with the element drawer open, under 4× CPU throttling in Chrome.
2. Ambient CSS animations SHALL animate only `transform` and `opacity`; decorative layers SHALL NOT use animated `filter`, animated `box-shadow` or `background-attachment: fixed`; backdrop blur SHALL be capped at 8px.
3. Animated scenes SHALL pause while off screen, and the page behind a modal SHALL pause while the modal is open.
4. Small screens and low-power devices SHALL render fewer particles.
5. A live price tick SHALL re-render only the components that display changed live data.
6. Below-the-fold landing sections SHALL be lazily rendered and code-split while remaining in the static HTML.
7. No visual element or feature SHALL be removed to achieve R6.1–R6.6.

### Requirement R7: Rune Sigil logo

#### Acceptance Criteria

1. THE App SHALL use a Rune Sigil logo: the alchemical gold sign (circle, centre dot, radiating rays) inside a thin glowing ring of rune marks, in ghostly cyan #22D3EE with a potion violet #C084FC gradient and glow; no gold or yellow.
2. THE logo SHALL be a hand-built inline SVG component, crisp from 16px to 256px, with simplified geometry at small sizes.
3. THE header SHALL show it beside the wordmark with a slow ring rotation and soft glow pulse (transform/opacity only), stopped under reduced motion; the footer SHALL show it static.
4. THE logo SHALL be the favicon (`app/icon.svg` plus a PNG fallback), the apple-icon, and part of the Open Graph image.

### Requirement R8: Realistic vial contents

#### Acceptance Criteria

1. EVERY tradable vial (exchange shelf, hero, exchange preview, flicker tiles, portfolio) SHALL show its element's real substance, driven by one appearance map (state, colours, effects) covering all tradable elements.
2. Contents SHALL include motion touches (bubbles/fizz, sparks, vapour, glints, shimmer, sheen, swirl), with liquids sloshing and solids settling on hover.
3. Contents SHALL follow R6: CSS only, transform/opacity keyframes, no blur, paused off screen and behind modals, fewer particles on phones and low-power devices, and no particles or motion under reduced motion.
4. Vial labels SHALL keep ≥ 4.5:1 contrast over every colour the contents can show.
