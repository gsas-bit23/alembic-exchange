# Price Sources — Alembic Exchange

This file must stay in sync with `src/data/prices.json`. Update it whenever price data changes.

## Sources

### 1. USGS Mineral Commodity Summaries 2026

- **Licence**: Public domain (US government work, no attribution legally required, but given here for transparency).
- **URL**: https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries
- **Usage**: Primary source for mineral and element commodity prices (e.g. magnesium, titanium, vanadium, chromium, manganese, gallium, germanium, yttrium, zirconium, niobium, molybdenum, ruthenium, rhodium, indium, antimony, neodymium, tantalum, tungsten, rhenium, iridium, cobalt, bismuth, uranium, barite).
- **Unit conversion**: USGS quotes are often per metric tonne (multiply by 0.001 to reach USD/kg) or per short ton (multiply by 0.001102 to reach USD/kg). Some entries are per troy oz (multiply by 32.1507 to reach USD/kg). Convert to USD/kg before recording in `prices.json`.
- **Publication cadence**: Annually, typically released in January of the reference year.

### 2. World Bank Pink Sheet

- **Licence**: CC BY 4.0. Attribution required:
  > "World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0"
- **URL**: https://www.worldbank.org/en/research/commodity-markets
- **Usage**: Primary source for LME-traded metals (lithium carbonate, aluminium, nickel, copper, zinc, iron ore, lead, silver, palladium, platinum, tin, sulfur, potash).
- **Publication cadence**: Monthly XLSX updated around the 6th of each month.

## Required Attribution (must appear in the App's About page)

- USGS Mineral Commodity Summaries 2026 — public domain, no attribution legally required but given for transparency.
- World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0 — link to https://www.worldbank.org/en/research/commodity-markets

## As-Of Dates

| Commodity | Symbol | Source | as-of date | Price (USD/kg) |
|-----------|--------|--------|-----------|---------------|
| Lithium (carbonate) | Li | World Bank Pink Sheet | 2026-01-06 | 9.80 |
| Magnesium (metal) | Mg | USGS MCS 2026 | 2026-01-30 | 2.40 |
| Aluminium | Al | World Bank Pink Sheet | 2026-01-06 | 2.65 |
| Quartz / Silicon | Si | USGS MCS 2026 | 2026-01-30 | 150.00 |
| Sulfur | S | World Bank Pink Sheet | 2026-01-06 | 0.09 |
| Potash (KCl) | K | World Bank Pink Sheet | 2026-01-06 | 0.31 |
| Titanium (sponge) | Ti | USGS MCS 2026 | 2026-01-30 | 12.50 |
| Vanadium (V₂O₅) | V | USGS MCS 2026 | 2026-01-30 | 13.20 |
| Chromium (chromite) | Cr | USGS MCS 2026 | 2026-01-30 | 0.15 |
| Manganese (ore) | Mn | USGS MCS 2026 | 2026-01-30 | 0.16 |
| Iron ore (62% Fe) | Fe | World Bank Pink Sheet | 2026-01-06 | 0.11 |
| Cobalt | Co | USGS MCS 2026 | 2026-01-30 | 33.00 |
| Nickel | Ni | World Bank Pink Sheet | 2026-01-06 | 16.40 |
| Copper | Cu | World Bank Pink Sheet | 2026-01-06 | 9.20 |
| Zinc | Zn | World Bank Pink Sheet | 2026-01-06 | 2.80 |
| Gallium | Ga | USGS MCS 2026 | 2026-01-30 | 330.00 |
| Germanium | Ge | USGS MCS 2026 | 2026-01-30 | 2250.00 |
| Yttrium (oxide) | Y | USGS MCS 2026 | 2026-01-30 | 9.20 |
| Zirconium (sponge) | Zr | USGS MCS 2026 | 2026-01-30 | 14.00 |
| Niobium (ferroniobium) | Nb | USGS MCS 2026 | 2026-01-30 | 42.00 |
| Molybdenum | Mo | USGS MCS 2026 | 2026-01-30 | 22.00 |
| Ruthenium | Ru | USGS MCS 2026 | 2026-01-30 | 520.00 |
| Rhodium | Rh | USGS MCS 2026 | 2026-01-30 | 148000.00 |
| Palladium | Pd | World Bank Pink Sheet | 2026-01-06 | 31800.00 |
| Silver | Ag | World Bank Pink Sheet | 2026-01-06 | 1050.00 |
| Indium | In | USGS MCS 2026 | 2026-01-30 | 310.00 |
| Tin | Sn | World Bank Pink Sheet | 2026-01-06 | 29.50 |
| Antimony | Sb | USGS MCS 2026 | 2026-01-30 | 55.00 |
| Barite | Ba | USGS MCS 2026 | 2026-01-30 | 0.18 |
| Neodymium (oxide) | Nd | USGS MCS 2026 | 2026-01-30 | 62.00 |
| Tantalum (oxide) | Ta | USGS MCS 2026 | 2026-01-30 | 310.00 |
| Tungsten (APT) | W | USGS MCS 2026 | 2026-01-30 | 34.00 |
| Rhenium (pellet) | Re | USGS MCS 2026 | 2026-01-30 | 1450.00 |
| Iridium | Ir | USGS MCS 2026 | 2026-01-30 | 152000.00 |
| Platinum | Pt | World Bank Pink Sheet | 2026-01-06 | 35200.00 |
| Gold | Au | World Bank Pink Sheet | 2026-01-06 | 85500.00 |
| Lead | Pb | World Bank Pink Sheet | 2026-01-06 | 2.05 |
| Bismuth | Bi | USGS MCS 2026 | 2026-01-30 | 6.20 |
| Uranium (U₃O₈) | U | USGS MCS 2026 | 2026-01-30 | 145.00 |

**Latest as-of used:**

| Source | Latest as-of |
|--------|-------------|
| USGS Mineral Commodity Summaries 2026 | 2026-01-30 |
| World Bank Pink Sheet | 2026-01-06 |

## Mineral entries (`kind: "mineral"`)

Three grid cells are occupied by minerals rather than the pure element:

| Symbol | Vial label | Mineral | Dominant element |
|--------|-----------|---------|-----------------|
| Si | Silicon | Quartz (high-purity silica, SiO₂) | Silicon (14) |
| K | Potassium | Potash (KCl) | Potassium (19) |
| Ba | Barium | Barite (BaSO₄) | Barium (56) |

## Update Procedure

1. Fetch the latest USGS MCS PDF/table from https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries and/or the World Bank Pink Sheet XLSX from https://www.worldbank.org/en/research/commodity-markets.
2. Convert each commodity price to USD/kg (see unit conversion notes above).
3. Edit `src/data/prices.json`:
   - Update `priceUsdPerKg` with the new value.
   - Update `asOf` to the new publication date (ISO format `YYYY-MM-DD`).
4. Update the "As-Of Dates" table in this file.
5. Verify no symbol mismatches between `prices.json` and `elements.json` (all price symbols must have `tradable: true` in elements.json and matching `vialColor`).
6. Run `npm test` to confirm smoke and property tests pass.
7. If a commodity is added or removed, update both data files and this steering file consistently.
