// Build-time data for the About / Credits page (Req 7.2, 7.3) and the
// colour-contrast table in README.md (Req 6.1).
// Pure functions over bundled data so the page stays a static server component.
import { BACKGROUNDS, BASE_BG, contrastRatio } from './contrast';
import { PRICE_SOURCES, type PriceRecord, type PriceSource } from './types';

export const WORLD_BANK_ATTRIBUTION =
  'World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0';
export const WORLD_BANK_URL = 'https://www.worldbank.org/en/research/commodity-markets';
export const CC_BY_4_URL = 'https://creativecommons.org/licenses/by/4.0/';
export const USGS_URL =
  'https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries';

export const EIA_URL = 'https://www.eia.gov/uranium/marketing/';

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
 * (theme.test.ts keeps that file honest; credits.test.ts checks these match it
 * and the README contrast table).
 */
export const TEXT_PALETTE = [
  { token: 'fg', hex: '#f1ecff', role: 'Primary body text (moonlight)' },
  { token: 'muted', hex: '#b9b2dc', role: 'Secondary text' },
  { token: 'faint', hex: '#8f88bd', role: 'Captions, corked labels' },
  { token: 'accent', hex: '#22d3ee', role: 'Ghostly cyan: prices, links, focus ring' },
  { token: 'accent-bright', hex: '#67e8f9', role: 'Hover accent' },
  { token: 'spirit', hex: '#c084fc', role: 'Potion violet: simulated-market label' },
  { token: 'gain', hex: '#34d399', role: 'Toxic green: gains' },
  { token: 'loss', hex: '#fb7185', role: 'Losses, errors, warnings' },
] as const;

export interface ContrastRow {
  token: string;
  hex: string;
  role: string;
  /** Ratio against the base page background. */
  ratio: number;
  /** Lowest ratio across every background token (the worst case). */
  minRatio: number;
}

/** WCAG contrast of each text token against the base and every other background. */
export function contrastMatrix(bg: string = BASE_BG): ContrastRow[] {
  return TEXT_PALETTE.map((c) => ({
    ...c,
    ratio: contrastRatio(c.hex, bg),
    minRatio: Math.min(...BACKGROUNDS.map((b) => contrastRatio(c.hex, b))),
  }));
}
