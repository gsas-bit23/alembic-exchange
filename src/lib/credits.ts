// Build-time data for the About / Credits page (Req 7.2, 7.3, 6.1).
// Pure functions over bundled data so the page stays a static server component.
import { contrastRatio, NIGHT_BG } from './contrast';
import { PRICE_SOURCES, type PriceRecord, type PriceSource } from './types';

export const WORLD_BANK_ATTRIBUTION =
  'World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0';
export const WORLD_BANK_URL = 'https://www.worldbank.org/en/research/commodity-markets';
export const CC_BY_4_URL = 'https://creativecommons.org/licenses/by/4.0/';
export const USGS_URL =
  'https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries';

export interface SourceSummary {
  source: PriceSource;
  count: number;
  latestAsOf: string | null;
  commodities: { symbol: string; name: string }[];
}

/** Group price records by source: count, latest as-of date, commodity list. */
export function summarizeSources(records: readonly PriceRecord[]): SourceSummary[] {
  return PRICE_SOURCES.map((source) => {
    const rows = records.filter((r) => r.source === source);
    const latestAsOf = rows.reduce<string | null>(
      (max, r) => (max === null || r.asOf > max ? r.asOf : max),
      null,
    );
    return {
      source,
      count: rows.length,
      latestAsOf,
      commodities: rows.map(({ symbol, name }) => ({ symbol, name })),
    };
  });
}

/**
 * Text colour tokens, mirroring `--color-*` in src/app/globals.css
 * (theme.test.ts keeps that file honest; credits.test.ts checks these match).
 */
export const TEXT_PALETTE = [
  { token: 'parchment', hex: '#f3e6c8', role: 'Primary body text' },
  { token: 'bone', hex: '#d9c39a', role: 'Secondary text' },
  { token: 'ash', hex: '#b89f78', role: 'Muted text, captions' },
  { token: 'dust', hex: '#9a8466', role: 'Faintest text (corked labels)' },
  { token: 'candle', hex: '#f5c26b', role: 'Gold crowns, accents, focus ring' },
  { token: 'flame', hex: '#e8a04a', role: 'Hover / active accent' },
  { token: 'ember', hex: '#e07b3c', role: 'Warnings' },
  { token: 'verdigris', hex: '#8fd4b0', role: 'Gains' },
  { token: 'blood', hex: '#ef7b6b', role: 'Losses, errors' },
  { token: 'wisp', hex: '#c9a7e8', role: 'Simulated-market label' },
] as const;

export interface ContrastRow {
  token: string;
  hex: string;
  role: string;
  ratio: number;
}

/** WCAG contrast of each text token against the #1a1008 base background. */
export function contrastMatrix(bg: string = NIGHT_BG): ContrastRow[] {
  return TEXT_PALETTE.map((c) => ({ ...c, ratio: contrastRatio(c.hex, bg) }));
}
