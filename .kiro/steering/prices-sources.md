# Price Sources — Alembic Exchange

This file must stay in sync with `src/data/prices.json`. Update it whenever price data changes.

## Sources

### 1. USGS Mineral Commodity Summaries 2026

- **Licence**: Public domain (US government work, no attribution legally required, but given here for transparency).
- **URL**: https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries
- **Usage**: Primary source for mineral and element commodity prices (e.g. lithium, magnesium, silicon (quartz), sulfur, titanium, vanadium, chromium, manganese, cobalt, gallium, germanium, yttrium, zirconium, niobium, molybdenum, ruthenium, rhodium, palladium, indium, antimony, barite, neodymium, tantalum, tungsten, rhenium, iridium, bismuth).
- **Values**: The recorded values are the 2025 estimates from version 1.3 (May 2026), hence `asOf` `2026-05`.
- **Bases**: Mg European free market; Co LME cash; In U.S. warehouse; Mn 44% ore; W per kg of WO₃.
- **Unit conversion**: USGS quotes are often per metric tonne (multiply by 0.001 to reach USD/kg) or per short ton (multiply by 0.001102 to reach USD/kg). Some entries are per troy oz (multiply by 32.1507 to reach USD/kg). Convert to USD/kg before recording in `prices.json`.
- **Publication cadence**: Annually, typically released in January of the reference year, with later versions.

### 2. World Bank Pink Sheet

- **Licence**: CC BY 4.0. Attribution required:
  > "World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0"
- **URL**: https://www.worldbank.org/en/research/commodity-markets
- **Usage**: Primary source for LME-traded metals and fertilisers (aluminium, nickel, copper, zinc, iron ore, lead, silver, platinum, gold, tin, potash).
- **Publication cadence**: Monthly XLSX updated around the 6th of each month.

### 3. EIA Uranium Marketing Annual Report 2025

- **Licence**: Public domain (US government work, no attribution legally required, but given here for transparency).
- **Publisher**: U.S. Energy Information Administration.
- **URL**: https://www.eia.gov/uranium/marketing/
- **Usage**: Source for uranium (U₃O₈).
- **Publication cadence**: Annually.

## Required Attribution (must appear in the App's About page)

- USGS Mineral Commodity Summaries 2026 — public domain, no attribution legally required but given for transparency.
- EIA Uranium Marketing Annual Report 2025 — U.S. Energy Information Administration, public domain, link to https://www.eia.gov/uranium/marketing/
- World Bank Pink Sheet, © The World Bank, licensed under CC BY 4.0 — link to https://www.worldbank.org/en/research/commodity-markets

## As-Of Dates

| Commodity | Symbol | Source | as-of date | Price (USD/kg) |
|-----------|--------|--------|-----------|---------------|
| Lithium (carbonate) | Li | USGS MCS 2026 | 2026-05 | 9.00 |
| Magnesium (metal) | Mg | USGS MCS 2026 | 2026-05 | 2.50 |
| Aluminium | Al | World Bank Pink Sheet | 2026-01-06 | 2.88 |
| Quartz (cultured crystal, as grown) | Si | USGS MCS 2026 | 2026-05 | 200.00 |
| Sulfur | S | USGS MCS 2026 | 2026-05 | 0.18 |
| Potash (KCl) | K | World Bank Pink Sheet | 2026-01-06 | 0.36 |
| Titanium (sponge) | Ti | USGS MCS 2026 | 2026-05 | 12.00 |
| Vanadium (V₂O₅) | V | USGS MCS 2026 | 2026-05 | 11.07 |
| Chromium (chromite) | Cr | USGS MCS 2026 | 2026-05 | 0.29 |
| Manganese (ore, 44% Mn) | Mn | USGS MCS 2026 | 2026-05 | 0.20 |
| Iron ore (62% Fe) | Fe | World Bank Pink Sheet | 2026-01-06 | 0.10 |
| Cobalt | Co | USGS MCS 2026 | 2026-05 | 33.07 |
| Nickel | Ni | World Bank Pink Sheet | 2026-01-06 | 14.88 |
| Copper | Cu | World Bank Pink Sheet | 2026-01-06 | 11.79 |
| Zinc | Zn | World Bank Pink Sheet | 2026-01-06 | 3.17 |
| Gallium | Ga | USGS MCS 2026 | 2026-05 | 580.00 |
| Germanium | Ge | USGS MCS 2026 | 2026-05 | 4100.00 |
| Yttrium (oxide) | Y | USGS MCS 2026 | 2026-05 | 9.00 |
| Zirconium (sponge) | Zr | USGS MCS 2026 | 2026-05 | 22.00 |
| Niobium (ferroniobium) | Nb | USGS MCS 2026 | 2026-05 | 26.00 |
| Molybdenum | Mo | USGS MCS 2026 | 2026-05 | 51.00 |
| Ruthenium | Ru | USGS MCS 2026 | 2026-05 | 22184.02 |
| Rhodium | Rh | USGS MCS 2026 | 2026-05 | 186474.33 |
| Palladium | Pd | USGS MCS 2026 | 2026-05 | 35365.82 |
| Silver | Ag | World Bank Pink Sheet | 2026-01-06 | 2002.99 |
| Indium | In | USGS MCS 2026 | 2026-05 | 370.00 |
| Tin | Sn | World Bank Pink Sheet | 2026-01-06 | 41.22 |
| Antimony | Sb | USGS MCS 2026 | 2026-05 | 55.12 |
| Barite | Ba | USGS MCS 2026 | 2026-05 | 0.21 |
| Neodymium (oxide) | Nd | USGS MCS 2026 | 2026-05 | 73.00 |
| Tantalum (oxide) | Ta | USGS MCS 2026 | 2026-05 | 180.00 |
| Tungsten (concentrate, WO₃ content) | W | USGS MCS 2026 | 2026-05 | 38.00 |
| Rhenium (pellet) | Re | USGS MCS 2026 | 2026-05 | 2600.00 |
| Iridium | Ir | USGS MCS 2026 | 2026-05 | 141463.28 |
| Platinum | Pt | World Bank Pink Sheet | 2026-01-06 | 60861.36 |
| Gold | Au | World Bank Pink Sheet | 2026-01-06 | 138537.57 |
| Lead | Pb | World Bank Pink Sheet | 2026-01-06 | 1.94 |
| Bismuth | Bi | USGS MCS 2026 | 2026-05 | 44.09 |
| Uranium (U₃O₈) | U | EIA Uranium Marketing Annual Report 2025 | 2026-08-13 | 128.88 |

**Latest as-of used:**

| Source | Latest as-of |
|--------|-------------|
| USGS Mineral Commodity Summaries 2026 | 2026-05 |
| World Bank Pink Sheet | 2026-01-06 |
| EIA Uranium Marketing Annual Report 2025 | 2026-08-13 |

## Mineral entries (`kind: "mineral"`)

Three grid cells are occupied by minerals rather than the pure element:

| Symbol | Vial label | Mineral | Dominant element |
|--------|-----------|---------|-----------------|
| Si | Silicon | Quartz (cultured crystal, as grown) | Silicon (14) |
| K | Potassium | Potash (KCl) | Potassium (19) |
| Ba | Barium | Barite (BaSO₄) | Barium (56) |

## Update Procedure

1. Fetch the latest USGS MCS PDF/table from https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries, the World Bank Pink Sheet XLSX from https://www.worldbank.org/en/research/commodity-markets and/or the EIA report from https://www.eia.gov/uranium/marketing/.
2. Convert each commodity price to USD/kg (see unit conversion notes above).
3. Edit `src/data/prices.json`:
   - Update `priceUsdPerKg` with the new value.
   - Update `asOf` to the new publication date (ISO format `YYYY-MM-DD`, or `YYYY-MM` for monthly USGS values).
4. Update the "As-Of Dates" table in this file.
5. Verify no symbol mismatches between `prices.json` and `elements.json` (all price symbols must have `tradable: true` in elements.json and matching `vialColor`).
6. Run `npm test` to confirm smoke and property tests pass.
7. If a commodity is added or removed, update both data files and this steering file consistently.
