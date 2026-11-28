# Requirements Document

## Introduction

Alembic Exchange is a browser-based, paper-trading market web app built as a Kiroween 2026 contest entry. Users browse a haunted periodic table rendered as glowing glass vials, then buy and sell elements and minerals priced in USD per kilogram using fictional "gold crowns" (no real money). Prices are seeded from public-domain reference data (USGS Mineral Commodity Summaries 2026, World Bank Pink Sheet) and augmented by a clearly-labelled simulated price-tick algorithm so the market moves live. The app runs entirely in the browser using Next.js (App Router), TypeScript, and Tailwind CSS; state is persisted via `localStorage`, and there is no paid backend or external paid API.

The app targets the Kiroween Costume Contest category: it must be both technically functional and visually immersive — a polished alchemist's apothecary aesthetic with accessible, keyboard-navigable UI.

---

## Glossary

- **App**: The Alembic Exchange Next.js web application.
- **Element**: One of the 118 chemical elements in the standard periodic table.
- **Mineral**: A commodity mineral or compound (e.g. quartz, barite) that may occupy its own tradable slot associated with an element position.
- **Vial**: The visual representation of one periodic-table grid cell, styled as a glowing glass vial filled with coloured liquid.
- **Tradable_Vial**: A Vial whose element or mineral has a reference price and can be bought or sold.
- **Corked_Vial**: A Vial whose element or mineral has no meaningful commodity price; it is visually sealed (dim, cork stopper) and cannot be traded.
- **Gold_Crown**: The fictional paper-money currency of the App, pegged 1:1 to USD for all calculations.
- **Purse**: The user's current Gold_Crown balance stored in localStorage.
- **Portfolio**: The user's current holdings: a list of (element/mineral, quantity in kg, average cost basis in Gold_Crowns/kg) tuples, stored in localStorage.
- **Trade_History**: An append-only log of completed buy/sell transactions stored in localStorage.
- **Reference_Price**: The base price in USD/kg sourced from USGS Mineral Commodity Summaries 2026 or World Bank Pink Sheet, bundled as static JSON.
- **Spirit_Tick**: A simulated, clearly-labelled random-walk price change applied to Reference_Price in-session to make prices move live.
- **Live_Price**: The current in-session price of a Tradable_Vial, computed as Reference_Price × Spirit_Tick multiplier.
- **Price_Chart**: A time-series line chart showing Live_Price history for a single element within a session.
- **Element_Drawer**: A slide-in panel showing element detail, Price_Chart, and buy/sell controls.
- **Disclaimer**: A persistent notice that the App is for educational paper trading only, prices are approximate references, and nothing constitutes financial advice.
- **Reduced_Motion**: The CSS `prefers-reduced-motion: reduce` media query state.
- **USGS_Data**: USGS Mineral Commodity Summaries 2026 (public domain).
- **WorldBank_Data**: World Bank Pink Sheet commodity prices (CC BY 4.0).
- **Steering_File**: A `.kiro/steering/*.md` file that provides persistent context to the Kiro AI agent about the project.
- **Hook**: A `.kiro/hooks/*.json` file that triggers automated agent actions on file-save or other events.

---

## Requirements

### Requirement 1: Periodic Table Vial Grid

**User Story:** As a user, I want to see the full 118-element periodic table rendered as a grid of glass vials, so that I can browse all elements at a glance and immediately identify which ones I can trade.

#### Acceptance Criteria

1. THE App SHALL render all 118 element positions in the standard IUPAC periodic table layout (18 columns × 7 main rows plus 2 lanthanide/actinide rows).
2. WHEN an element position maps to a Tradable_Vial, THE App SHALL display the Vial with a coloured liquid-fill animation and a glowing border.
3. WHEN an element position maps to a Corked_Vial, THE App SHALL display the Vial in a dimmed state with a cork-stopper icon and no liquid animation.
4. WHEN a user hovers over or focuses a Corked_Vial, THE App SHALL display a tooltip explaining why trading is unavailable for that element (e.g. "no commercial market", "radioactive — sealed for safety").
5. THE App SHALL display on each Vial the element symbol, atomic number, and (for Tradable_Vials) the current Live_Price formatted as "◈ X.XX / kg".
6. WHEN a user clicks or presses Enter on a Tradable_Vial, THE App SHALL open the Element_Drawer for that element.
7. THE App SHALL include between 25 and 40 Tradable_Vials drawn from elements and minerals with real reference prices in USGS_Data or WorldBank_Data.
8. THE App SHALL make the vial grid keyboard-navigable using arrow keys to move between cells, Tab to reach the grid, and Enter/Space to open the Element_Drawer.

---

### Requirement 2: Price Data and Spirit Tick Engine

**User Story:** As a user, I want prices to reflect real-world commodity references and also move live during my session, so that the market feels alive while remaining clearly grounded in real data.

#### Acceptance Criteria

1. THE App SHALL bundle a static `prices.json` file containing the Reference_Price in USD/kg for each Tradable_Vial, together with the data source name ("USGS Mineral Commodity Summaries 2026" or "World Bank Pink Sheet") and the as-of date.
2. THE App SHALL attribute USGS_Data as public domain and WorldBank_Data as licensed under CC BY 4.0 on a visible credits page or modal.
3. WHEN the App initialises a session, THE App SHALL start the Spirit_Tick engine, which applies a random-walk multiplier to each Reference_Price independently every 15 to 60 seconds.
4. THE Spirit_Tick engine SHALL clamp each Live_Price to a range of 50% to 200% of the element's Reference_Price so prices cannot collapse to zero or explode unrealistically.
5. THE App SHALL display a clearly visible label reading "⚗ Simulated market — prices do not reflect real-time data" adjacent to any Live_Price shown to the user.
6. WHEN a session ends (tab closed or refreshed), THE App SHALL discard Spirit_Tick state so prices reset to Reference_Price on next load.
7. IF the `prices.json` file fails to load, THEN THE App SHALL display an error message and prevent trading until the data is available.
8. FOR ALL Tradable_Vials, the Live_Price SHALL be a deterministic function of Reference_Price and the current Spirit_Tick multiplier (round-trip property: multiplier × Reference_Price = Live_Price, with no additional hidden offsets).

---

### Requirement 3: Purse and Transaction System

**User Story:** As a user, I want a starting purse of 10,000 gold crowns and the ability to buy and sell tradable elements by weight, so that I can experience commodity trading without spending real money.

#### Acceptance Criteria

1. WHEN a new user visits the App for the first time (no localStorage state), THE App SHALL initialise the Purse to 10,000 Gold_Crowns.
2. THE App SHALL display the Purse balance persistently in the site header, formatted as "◈ X,XXX.XX".
3. WHEN a user submits a buy order for Q kg of a Tradable_Vial at Live_Price P, THE App SHALL deduct (Q × P × (1 + fee_rate)) from the Purse, add Q kg to the Portfolio at a weighted average cost basis, and append a record to Trade_History.
4. WHEN a user submits a sell order for Q kg of a Tradable_Vial at Live_Price P, THE App SHALL add (Q × P × (1 − fee_rate)) to the Purse, deduct Q kg from the Portfolio, and append a record to Trade_History.
5. THE App SHALL apply a transaction fee of 0.5% (fee_rate = 0.005) to all buy and sell orders and display the fee amount in Gold_Crowns before the user confirms.
6. IF a buy order total (including fee) exceeds the current Purse balance, THEN THE App SHALL disable the confirm button and display "Insufficient gold crowns".
7. IF a sell order quantity exceeds the user's current holding for that element, THEN THE App SHALL disable the confirm button and display "Insufficient holdings".
8. THE App SHALL persist the Purse balance and Portfolio to localStorage after every completed transaction so the state survives a page reload.
9. THE App SHALL provide a "Reset Account" action that restores the Purse to 10,000 Gold_Crowns, clears the Portfolio, and clears Trade_History, only after the user confirms the action in a dialog.

---

### Requirement 4: Portfolio, Trade History, and P&L

**User Story:** As a user, I want to view my current holdings, unrealised profit and loss, and a full trade history, so that I can track my performance as an alchemist trader.

#### Acceptance Criteria

1. THE App SHALL provide a Portfolio page or panel listing each held element with: element name, symbol, quantity in kg, average cost basis in Gold_Crowns/kg, current Live_Price, and unrealised P&L in Gold_Crowns and as a percentage.
2. WHEN Live_Price changes due to a Spirit_Tick update, THE App SHALL recalculate and re-render the unrealised P&L for all Portfolio rows in real time.
3. THE App SHALL display a Portfolio summary row showing total invested value, total current value, and total unrealised P&L.
4. THE App SHALL provide a Trade History page or panel listing all completed transactions in reverse-chronological order with: timestamp, element name, action (Buy/Sell), quantity in kg, price per kg, fee, and net Gold_Crowns exchanged.
5. THE App SHALL allow the user to filter Trade_History by element name using a text input.
6. WHEN the Portfolio is empty, THE App SHALL display a contextual empty state message such as "Your alembic is empty — start trading to fill your vials."
7. IF localStorage is unavailable or corrupted, THEN THE App SHALL display a warning and fall back to in-memory state for the session.

---

### Requirement 5: Element Detail Drawer

**User Story:** As a user, I want to open a detail panel for any tradable element, so that I can read about the element, see its price history, and place a trade without losing my place on the periodic table.

#### Acceptance Criteria

1. WHEN a user opens the Element_Drawer, THE App SHALL display: element name, symbol, atomic number, group/period, a brief description of real-world uses (max 80 words), the Reference_Price with source and as-of date, and the current Live_Price with the simulated-market label.
2. THE App SHALL render a Price_Chart in the Element_Drawer showing Live_Price over time for the current session, with clearly labelled axes (time and Gold_Crowns/kg).
3. THE App SHALL include buy and sell quantity inputs and a confirm button inside the Element_Drawer so trades can be placed without navigating away.
4. WHEN the Element_Drawer is open, THE App SHALL trap keyboard focus within the drawer and return focus to the triggering Vial when the drawer closes.
5. WHEN a user presses Escape while the Element_Drawer is open, THE App SHALL close the drawer.
6. THE App SHALL animate the Element_Drawer sliding in from the right using a CSS transition of 200ms to 300ms duration.
7. WHILE Reduced_Motion is active, THE App SHALL suppress the slide animation and show the Element_Drawer immediately without transition.

---

### Requirement 6: Haunted Costume UI and Accessibility

**User Story:** As a user, I want a visually immersive dark-themed apothecary experience with spooky animations and accessible design, so that the app feels like a true Kiroween entry without excluding users with accessibility needs.

#### Acceptance Criteria

1. THE App SHALL apply a candlelit dark colour palette as the default and only theme, with background colours no lighter than #1a1008 and text colours achieving a minimum contrast ratio of 4.5:1 against their backgrounds (WCAG AA).
2. THE App SHALL animate Tradable_Vials with a bubbling liquid CSS animation that cycles continuously while the Vial is visible.
3. THE App SHALL apply a flickering glow CSS animation to lit Vials simulating candlelight, using a keyframe animation with at least three opacity/shadow steps.
4. THE App SHALL style element labels using an apothecary-inspired serif or display font (e.g. a web-safe serif or a free Google Font such as "Cinzel") and body text in a readable sans-serif.
5. THE App SHALL include a sound toggle button in the site header that is off by default; WHEN toggled on, THE App SHALL play ambient haunted-laboratory audio loops using the Web Audio API or HTML `<audio>` elements with volume capped at 50%.
6. WHILE Reduced_Motion is active, THE App SHALL disable all CSS keyframe animations (bubbling, flickering glow, drawer slide) and replace them with static equivalents (solid glow, no bubble movement).
7. THE App SHALL provide visible focus indicators (minimum 2px outline) on all interactive elements that meet WCAG AA contrast requirements.
8. THE App SHALL include appropriate ARIA roles and labels on the vial grid (`role="grid"`), individual vials (`role="gridcell"`), the Element_Drawer (`role="dialog"`, `aria-modal="true"`), and the sound toggle (`aria-pressed`).
9. WHEN a trade is completed, THE App SHALL announce the result to screen readers using an `aria-live="polite"` region.
10. THE App SHALL be fully operable using keyboard alone, with no functionality requiring a pointer device.

---

### Requirement 7: Disclaimer and Data Attribution

**User Story:** As a user, I want clear disclosures about the nature of the app and the origin of its price data, so that I am never misled about financial or data accuracy.

#### Acceptance Criteria

1. THE App SHALL display the Disclaimer on every page in a persistent footer or banner: "Alembic Exchange is an educational paper-trading simulation. Prices are approximate references only and do not constitute financial advice."
2. THE App SHALL provide a Credits modal or page listing USGS_Data as the source for mineral prices (public domain, no attribution required but given for transparency) and WorldBank_Data as the source for commodity prices (CC BY 4.0, attribution required).
3. THE App SHALL include the WorldBank_Data attribution text: "World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0" with a link to `https://www.worldbank.org/en/research/commodity-markets`.
4. WHEN the simulated-market label is displayed, THE App SHALL make it visually distinct from the Live_Price value using a different font style (italic) or colour so users cannot mistake it for a real-time feed.
5. THE App SHALL include an "About" link in the navigation that opens the Credits modal or page.

---

### Requirement 8: Project Steering Files

**User Story:** As a developer, I want persistent steering files in `.kiro/steering/` that give the Kiro agent consistent context about the product vision, technical stack, and project structure, so that every agent session starts with accurate, up-to-date project knowledge.

#### Acceptance Criteria

1. THE App repository SHALL contain a file at `.kiro/steering/product.md` describing the product vision, target audience, Kiroween contest context, and core constraints (no real money, no paid APIs, no backend database).
2. THE App repository SHALL contain a file at `.kiro/steering/tech.md` describing the technology stack (Next.js App Router, TypeScript, Tailwind CSS, localStorage), naming conventions, and testing strategy.
3. THE App repository SHALL contain a file at `.kiro/steering/structure.md` describing the project directory layout, the role of each top-level directory, and conventions for adding new elements to `prices.json`.
4. WHEN a Kiro agent session starts, THE App's steering files SHALL be in a state that accurately reflects the current implementation so the agent does not contradict existing code.
5. THE App repository SHALL contain a file at `.kiro/steering/prices-sources.md` documenting the specific USGS and World Bank source URLs, the as-of dates for each commodity price used, and instructions for updating price data, so the agent can keep data-source notes current.

---

### Requirement 9: Agent Hooks

**User Story:** As a developer, I want automated Kiro agent hooks that run quality checks and keep documentation in sync whenever relevant files change, so that the codebase stays consistent without manual reminders.

#### Acceptance Criteria

1. THE App repository SHALL contain a Hook at `.kiro/hooks/lint-on-save.json` that triggers ESLint and TypeScript type-checking on every `.ts` or `.tsx` file save, surfacing errors to the agent immediately.
2. THE App repository SHALL contain a Hook at `.kiro/hooks/test-on-save.json` that runs the project's unit test suite (via `vitest --run` or equivalent) whenever a file under `src/` is saved.
3. THE App repository SHALL contain a Hook at `.kiro/hooks/prices-source-sync.json` that reminds the agent to update `.kiro/steering/prices-sources.md` whenever `src/data/prices.json` is modified.
4. THE App repository SHALL contain a Hook at `.kiro/hooks/accessibility-reminder.json` that reminds the agent to verify ARIA labels and contrast ratios whenever a component file under `src/components/` is created or modified.
5. WHEN a Hook fires, THE Hook SHALL output a concise, actionable message that the agent can act on without additional context.

---

### Requirement 10: Performance and Deployment

**User Story:** As a user and developer, I want the app to load quickly and deploy easily on Vercel's free tier, so that there are no barriers to access or hosting costs.

#### Acceptance Criteria

1. THE App SHALL achieve a Lighthouse Performance score of 80 or above on a desktop profile when measured against the production Vercel deployment.
2. THE App SHALL be deployable to Vercel free tier using only `vercel deploy` with no additional configuration beyond environment variables.
3. THE App SHALL use Next.js static export (`output: 'export'`) or server-side rendering without requiring a paid serverless compute tier beyond Vercel's free allocation.
4. WHEN a user loads the App on a connection throttled to Fast 3G, THE App SHALL display meaningful content (the vial grid skeleton) within 3 seconds.
5. THE App SHALL not make any outbound network requests to paid external APIs at runtime; all price data SHALL be served from the bundled `prices.json` static file.
6. THE App SHALL include a `vercel.json` configuration file specifying the build command and output directory to ensure reproducible deployments.
