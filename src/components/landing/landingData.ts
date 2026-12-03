// Static facts for the landing page, derived from bundled data so the copy
// never drifts from the real market (redesign Req R2).
import elementsData from '@/data/elements.json';
import pricesData from '@/data/prices.json';
import { FEE_RATE, STARTING_PURSE } from '@/lib/ledger';
import { PRICE_SOURCES, type ElementInfo, type PriceRecord } from '@/lib/types';

const elements = elementsData as unknown as ElementInfo[];
const prices = pricesData as PriceRecord[];

export const LANDING_FACTS = {
  elementCount: elements.length,
  tradableCount: prices.length,
  startingPurse: STARTING_PURSE,
  feePercent: FEE_RATE * 100,
  sourceCount: PRICE_SOURCES.length,
} as const;

/** Symbols shown as floating vials in the hero and the exchange preview. */
export const HERO_SYMBOLS = ['Au', 'Cu', 'Li', 'Nd', 'Pt'] as const;
export const PREVIEW_SYMBOLS = ['Li', 'Al', 'Ti', 'Co', 'Ni', 'Cu', 'Ag', 'Nd', 'W', 'Pt', 'Au', 'U'] as const;
export const PREVIEW_FOCUS = 'Cu';

/** Tradable elements, in atomic-number order, for the flicker-in tile band. */
export const TILE_BAND = prices
  .map((p) => elements.find((e) => e.symbol === p.symbol))
  .filter((e): e is ElementInfo => e !== undefined)
  .sort((a, b) => a.number - b.number)
  .map((e) => ({ number: e.number, symbol: e.symbol, name: e.name, color: e.vialColor }));

export const FAQ = [
  {
    q: 'Is any real money involved?',
    a: 'No. You trade with gold crowns (◈), a fictional currency pegged 1:1 to the US dollar for realism. There are no payments, wallets or withdrawals, and nothing you do here can cost you a cent.',
  },
  {
    q: 'Where do the prices come from?',
    a: 'Every tradable vial starts from a real reference price per kilogram, taken from the USGS Mineral Commodity Summaries 2026 (public domain), the EIA Uranium Marketing Annual Report 2025 (public domain) and the World Bank Pink Sheet (CC BY 4.0). The About page lists every source and as-of date.',
  },
  {
    q: 'Why do prices move while I watch?',
    a: 'A seeded random walk called the Spirit_Tick nudges each price by at most ±5% every 15–60 seconds, and keeps it between 50% and 200% of its reference. It is a simulated market, labelled as such next to every live price.',
  },
  {
    q: 'Where is my portfolio stored?',
    a: 'Only in this browser’s localStorage. There is no account, no server and no tracking. Clearing site data, or pressing Reset Account on the portfolio page, starts you over with ◈ 10,000.',
  },
  {
    q: 'Why are some vials corked?',
    a: 'Only elements with a real, published commodity price can be traded. The others stay on the shelf, sealed, with a note explaining why: radioactive, no commercial market, or no reliable public price.',
  },
  {
    q: 'Can I use it with a keyboard or a screen reader?',
    a: 'Yes. The shelf is an ARIA grid you can walk with the arrow keys, the trade drawer traps and returns focus, trades are announced politely, every colour meets WCAG AA, and all animation stops when your system asks for reduced motion.',
  },
] as const;
