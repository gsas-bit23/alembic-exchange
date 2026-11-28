# Price Sources — Alembic Exchange

This file must stay in sync with `src/data/prices.json`. Update it whenever price data changes.

## Sources

### 1. USGS Mineral Commodity Summaries 2026

- **Licence**: Public domain (US government work).
- **URL**: https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries
- **Usage**: Primary source for mineral and element commodity prices (e.g. copper, aluminium, lithium, rare earths, gold, silver, iron ore).
- **Unit conversion**: USGS quotes are often per tonne or per pound; multiply or divide to reach USD/kg before recording in `prices.json`.

### 2. World Bank Pink Sheet

- **Licence**: CC BY 4.0. Attribution required:
  > "World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0"
- **URL**: https://www.worldbank.org/en/research/commodity-markets
- **Usage**: Fallback/secondary source for monthly commodity price series (metals index, minerals).

## Required Attribution (must appear in the App's About page)

- USGS Mineral Commodity Summaries 2026 — public domain, no attribution legally required but given for transparency.
- World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0 — link to https://www.worldbank.org/en/research/commodity-markets

## As-Of Dates

When adding or updating a price in `prices.json`, record the source publication date in the `asOf` field (e.g. `"2026-01-15"`). This file should summarise the latest as-of date per source:

| Source | Latest as-of used |
|--------|-------------------|
| USGS MCS 2026 | (to be filled when prices.json is populated) |
| World Bank Pink Sheet | (to be filled when prices.json is populated) |

## Update Procedure

1. Fetch the latest USGS MCS PDF/table and/or World Bank Pink Sheet XLSX.
2. Convert each commodity to USD/kg.
3. Edit `src/data/prices.json` (update `priceUsdPerKg` and `asOf`).
4. Update the "As-Of Dates" table above.
5. Verify the App still shows the correct source label per vial.
