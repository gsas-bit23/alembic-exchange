# Alembic Exchange

A haunted periodic-table paper-trading app for elements and minerals, priced in USD/kg.

Built for [Kiroween](https://kiroween.devpost.com/) (Costume Contest) in Kiro, spec-first with hooks and steering.

Built by Mateen Abbas ([@Android_user00](https://x.com/Android_user00) on X).

The costume is a spectral alchemist's apothecary: midnight navy and potion-violet surfaces, ghostly-cyan, violet and toxic-green glows, drifting fog, bubbling potions, glowing runes and periodic-table tiles that flicker in on scroll.

## Pages

- `/` — animated landing page (hero, live stats, how it works, features, live exchange preview, FAQ, CTA)
- `/exchange` — the 118-vial shelf, element drawer and trade form
- `/portfolio` — holdings, P&L, trade history, account reset
- `/about` — data sources and attributions

## Stack

Next.js 15 (static export), TypeScript, Tailwind CSS v4, `motion` (motion/react), `@fontsource` (Inter Tight, Inter, Geist Mono), `lucide-react`. Tests: Vitest, Testing Library, fast-check, axe-core (`npm test`).

## Accessibility

### Colour contrast

Every text colour is checked against the page background (`#060a1a`) and against every other surface up to the lightest panel (`#1c1442`). WCAG AA requires at least 4.5:1; the last column is the worst case.

| Colour | Used for | On #060a1a | Lowest |
|--------|----------|-----------:|-------:|
| fg `#f1ecff` | Primary body text (moonlight) | 17.06:1 | 14.81:1 AA |
| muted `#b9b2dc` | Secondary text | 9.82:1 | 8.52:1 AA |
| faint `#8f88bd` | Captions, corked labels | 6.03:1 | 5.23:1 AA |
| accent `#22d3ee` | Ghostly cyan: prices, links, focus ring | 10.90:1 | 9.46:1 AA |
| accent-bright `#67e8f9` | Hover accent | 13.59:1 | 11.80:1 AA |
| spirit `#c084fc` | Potion violet: simulated-market label | 7.45:1 | 6.47:1 AA |
| gain `#34d399` | Toxic green: gains | 10.25:1 | 8.89:1 AA |
| loss `#fb7185` | Losses, errors, warnings | 7.32:1 | 6.35:1 AA |

`src/lib/credits.test.ts` recomputes these ratios from `src/app/globals.css` and fails if this table drifts.

## Run locally

Requires Node.js 20 or later.

```bash
git clone https://github.com/gsas-bit23/alembic-exchange
cd alembic-exchange
npm ci
npm run dev
```

Open http://localhost:3000. Run the tests with `npm test`.

## Deploy

The app is a fully static Next.js export (`output: 'export'` → `out/`). It runs on the Vercel free (Hobby) tier with no serverless functions, no API routes, no paid APIs and no environment variables. Price data is bundled from `src/data/prices.json`; all user state lives in `localStorage`.

```bash
npm install -g vercel   # or use npx vercel
vercel login
vercel deploy           # preview deployment
vercel deploy --prod    # production deployment
```

`vercel.json` pins the build: `buildCommand: "next build"`, `outputDirectory: "out"`, `framework: null` (Vercel "Other" preset, so `out/` is served as plain static files), and `cleanUrls: true` so `/exchange`, `/portfolio` and `/about` resolve to `exchange.html`, `portfolio.html` and `about.html`.

To check locally: `npm run build`, then serve `out/` with any static file server.
## Lighthouse
The figures below predate the Spectral Apothecary redesign (landing page, motion, self-hosted fonts) and have not been re-measured; at that time `/` was the vial shelf, which now lives at `/exchange`.

Measured 2026-12-02 with Lighthouse 13.6.0, `--preset=desktop`, headless Google Chrome 156, against the `next build` static export served locally (`python3 -m http.server 4187` in `out/`). This is a local static server, not the production Vercel deployment.

| Page | Performance | Accessibility | FCP | LCP | TBT | CLS |
|------|-------------|---------------|-----|-----|-----|-----|
| `/` | 100 | 100 | 0.3 s | 0.3 s | 0 ms | 0 |
| `/portfolio.html` | 100 | 100 | 0.2 s | 0.2 s | 0 ms | 0.049 |
| `/about.html` | 100 | 100 | 0.3 s | 0.3 s | 0 ms | 0 |

Requirement 10.1 (Performance ≥ 80, desktop) is defined against the production Vercel deployment. After deploying, re-check manually:
```bash
npx lighthouse https://<your-deployment>.vercel.app --preset=desktop \
  --only-categories=performance,accessibility --view
```
To reproduce the local run: `npx next build`, serve `out/` on a free port (e.g. 4187), confirm the page title is "Alembic Exchange", then run the same command against `http://127.0.0.1:4187/` (add `--chrome-flags="--headless=new --no-sandbox"` in headless environments).

## License

MIT License, Copyright (c) 2026 Mateen Abbas. See [LICENSE](LICENSE).
