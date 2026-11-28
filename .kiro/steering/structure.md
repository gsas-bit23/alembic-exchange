# Structure Steering — Alembic Exchange

## Directory Layout

```
alembic-exchange/
├── .kiro/
│   ├── hooks/                    # Kiro agent hooks (see below)
│   ├── specs/alembic-exchange/  # Spec documents (requirements, design, tasks)
│   └── steering/                # These files
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── layout.tsx            # Root layout: theme, fonts, Disclaimer, sound toggle
│   │   ├── page.tsx              # Home: vial grid + portfolio summary
│   │   ├── portfolio/page.tsx    # Portfolio & trade history
│   │   └── about/page.tsx        # Credits, data sources, disclaimers
│   ├── components/
│   │   ├── VialGrid.tsx          # 118-cell grid, role="grid"
│   │   ├── Vial.tsx              # Single vial, role="gridcell"
│   │   ├── ElementDrawer.tsx     # Detail panel, role="dialog"
│   │   ├── PriceChart.tsx        # SVG line chart
│   │   ├── TradeForm.tsx         # Buy/sell quantity + confirm
│   │   ├── PortfolioTable.tsx
│   │   ├── TradeHistory.tsx
│   │   ├── SoundToggle.tsx       # Web Audio ambient loop, off by default
│   │   └── Disclaimer.tsx        # Persistent footer disclaimer
│   ├── lib/
│   │   ├── spiritTick.ts         # Seeded random-walk price engine
│   │   ├── purse.ts              # Purse + Portfolio + Trade_History logic
│   │   ├── storage.ts            # localStorage read/write, namespaced keys
│   │   ├── format.ts             # Gold_Crown / kg formatting
│   │   └── types.ts
│   └── data/
│       ├── prices.json           # Reference_Price, source, as-of date per element
│       └── elements.json         # 118 elements: name, symbol, number, uses, group/period
├── public/                        # favicon, ambient audio (if any)
├── tailwind.config.ts
├── vitest.config.ts
├── vercel.json
└── README.md
```

## Conventions for Adding/Updating Elements

- To add a tradable element: append an entry to `prices.json` with keys `symbol`, `name`, `priceUsdPerKg`, `source`, `asOf`, and `vialColor` (hex). The matching element in `elements.json` gains `"tradable": true`.
- To cork a vial: remove from `prices.json` and set `"tradable": false` plus a `"corkReason"` in `elements.json`.
- Keep 25–40 tradable vials at any time; never all 118.
- After editing `prices.json`, update `.kiro/steering/prices-sources.md` (the `prices-source-sync` hook reminds the agent).

## Vercel

- `vercel.json` pins the build to `next build` and static export. No env vars required for MVP.
