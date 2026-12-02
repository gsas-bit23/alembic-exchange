# Alembic Exchange

A haunted periodic-table paper-trading app for elements and minerals, priced in USD/kg.

Built for [Kiroween](https://kiroween.devpost.com/). The app itself will be built in Kiro (spec-first, with hooks and steering). This repo is only the project stub until that work begins.

## Status

Project scaffold only. No application code yet — that must be written with Kiro.

Planned stack: Next.js, later deployed on Vercel.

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
