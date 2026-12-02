// What is inside each tradable vial (Req R8): a data-driven appearance map
// for all tradable elements, reused by every place a vial is drawn (exchange
// shelf, hero, exchange preview, flicker tiles, portfolio).
//
// Each entry describes the real substance: its state of matter, three body
// colours (deep → base → highlight) and one or two animated effects. The
// `accent` colour always equals the element's vialColor in prices.json, so
// the vial glow and price chart stay tied to the data (a test checks it).
//
// Effects are drawn by <VialContents> with CSS keyframes that animate only
// transform and opacity (see `--animate-fx-*` in globals.css).

import pricesData from '@/data/prices.json';

export type MatterState = 'liquid' | 'metal' | 'powder' | 'crystal' | 'gas';

export type VialEffect =
  /** Fine glitter that breathes (liquid metals, gold). */
  | 'shimmer'
  /** A light band sweeping across a polished surface. */
  | 'sheen'
  /** Slow rotating eddies (coloured solutions). */
  | 'swirl'
  /** Small fast bubbles (reactive metals in oil). */
  | 'fizz'
  /** Bright reactive sparks at the surface. */
  | 'sparks'
  /** Coarse granules that settle now and then (ores). */
  | 'granules'
  /** Fine dust drifting down inside the vial (powders). */
  | 'dust'
  /** Field-line stripes that ripple (magnets). */
  | 'magnetic'
  /** Inner radioactive-style glow pulse. */
  | 'glow'
  /** Soft vapour curling up above the contents. */
  | 'vapour'
  /** Star glints on crystal facets. */
  | 'glint'
  /** A heavy metal bead that wobbles (liquid metal blob). */
  | 'blob'
  /** Rainbow oxide film drifting over the surface (bismuth, niobium). */
  | 'iridescent';

export interface VialAppearance {
  state: MatterState;
  /** Bottom of the body (shadowed side). */
  deep: string;
  /** Main body colour. */
  base: string;
  /** Lit surface / meniscus / glints. */
  highlight: string;
  /** Element vialColor (glow, bubbles of reactive metals). */
  accent: string;
  /** One or two effects, most characteristic first. */
  effects: readonly VialEffect[];
  /** Fill level as a fraction of the vial height. */
  level: number;
  /** What the contents represent, for docs and tooltips. */
  description: string;
}

type Entry = Omit<VialAppearance, 'accent'>;

const L = 0.62; // liquids
const M = 0.56; // metals
const P = 0.5; // powders
const X = 0.52; // crystals

const ENTRIES: Record<string, Entry> = {
  Li: { state: 'liquid', deep: '#7d7890', base: '#cfcbd8', highlight: '#ffffff', effects: ['fizz', 'vapour'], level: L, description: 'Silvery lithium fizzing in its oil bath' },
  Mg: { state: 'metal', deep: '#8f957f', base: '#d9dccf', highlight: '#ffffff', effects: ['sparks', 'vapour'], level: M, description: 'Magnesium ribbon throwing white sparks and smoke' },
  Al: { state: 'metal', deep: '#7d8594', base: '#c3c9d2', highlight: '#f4f7fb', effects: ['sheen'], level: M, description: 'Bright aluminium with a sliding sheen' },
  Si: { state: 'crystal', deep: '#9fb6cc', base: '#e8f4ff', highlight: '#ffffff', effects: ['glint'], level: X, description: 'Clear quartz points catching the light' },
  S: { state: 'powder', deep: '#b39a1e', base: '#e8d44a', highlight: '#fff38a', effects: ['dust'], level: P, description: 'Yellow sulfur powder with drifting dust' },
  K: { state: 'metal', deep: '#8e7f8a', base: '#d9cfd6', highlight: '#ffffff', effects: ['sparks', 'fizz'], level: M, description: 'Potassium reacting with lilac sparks' },
  Ti: { state: 'metal', deep: '#6e655f', base: '#b0a49c', highlight: '#e6ddd6', effects: ['granules', 'sheen'], level: M, description: 'Porous titanium sponge with a dull sheen' },
  V: { state: 'crystal', deep: '#8a3f24', base: '#d47a5a', highlight: '#f2b089', effects: ['glint'], level: X, description: 'Orange vanadium pentoxide flakes' },
  Cr: { state: 'metal', deep: '#7c8a94', base: '#c4ced4', highlight: '#ffffff', effects: ['sheen'], level: M, description: 'Mirror-bright chromium' },
  Mn: { state: 'powder', deep: '#4a3530', base: '#8c6a5e', highlight: '#c48c78', effects: ['granules'], level: P, description: 'Dark manganese ore granules' },
  Fe: { state: 'powder', deep: '#4a2c1a', base: '#8a5a3a', highlight: '#b8805a', effects: ['granules', 'dust'], level: P, description: 'Rust-red iron ore grit' },
  Co: { state: 'liquid', deep: '#24418a', base: '#4a78c8', highlight: '#8fb0f0', effects: ['swirl'], level: L, description: 'Deep cobalt-blue solution swirling' },
  Ni: { state: 'metal', deep: '#857f74', base: '#cdc8bc', highlight: '#f6f2ea', effects: ['sheen'], level: M, description: 'Warm silvery nickel' },
  Cu: { state: 'liquid', deep: '#7a3a18', base: '#c96f3a', highlight: '#f0a070', effects: ['swirl', 'shimmer'], level: L, description: 'Molten copper swirling orange-brown' },
  Zn: { state: 'metal', deep: '#5a6c80', base: '#9fb3c8', highlight: '#e0eaf4', effects: ['sheen', 'glint'], level: M, description: 'Bluish zinc with spangled crystals' },
  Ga: { state: 'liquid', deep: '#6e7a8c', base: '#b8c4d4', highlight: '#ffffff', effects: ['blob', 'shimmer'], level: L, description: 'Gallium melted into a heavy, wobbling silver bead' },
  Ge: { state: 'crystal', deep: '#6c6a64', base: '#b4b2ac', highlight: '#eceae4', effects: ['glint'], level: X, description: 'Grey germanium crystal shards' },
  Y: { state: 'powder', deep: '#a9b5ae', base: '#e6ece8', highlight: '#ffffff', effects: ['dust'], level: P, description: 'White yttrium oxide powder' },
  Zr: { state: 'metal', deep: '#8aa0ac', base: '#d4e8f0', highlight: '#ffffff', effects: ['sheen'], level: M, description: 'Pale zirconium sponge' },
  Nb: { state: 'metal', deep: '#5e6c78', base: '#9caab4', highlight: '#e2eaf0', effects: ['iridescent', 'sheen'], level: M, description: 'Niobium with an anodised rainbow film' },
  Mo: { state: 'metal', deep: '#5c6878', base: '#9aa8b8', highlight: '#e0e8f2', effects: ['sheen'], level: M, description: 'Steel-grey molybdenum' },
  Ru: { state: 'metal', deep: '#76687a', base: '#b8a8b8', highlight: '#efe6ef', effects: ['sheen'], level: M, description: 'Hard lavender-grey ruthenium' },
  Rh: { state: 'metal', deep: '#a8949c', base: '#e8e4e8', highlight: '#ffffff', effects: ['sheen', 'glint'], level: M, description: 'Brilliant rhodium plate' },
  Pd: { state: 'metal', deep: '#958a7e', base: '#d9cfc4', highlight: '#fbf6f0', effects: ['sheen'], level: M, description: 'Soft-white palladium' },
  Ag: { state: 'liquid', deep: '#7e8794', base: '#ccd2da', highlight: '#ffffff', effects: ['sheen', 'shimmer'], level: L, description: 'Molten silver with a metallic sheen' },
  In: { state: 'metal', deep: '#757c94', base: '#c0c6d6', highlight: '#f4f6ff', effects: ['sheen'], level: M, description: 'Soft, bluish indium' },
  Sn: { state: 'metal', deep: '#8e95a0', base: '#d9dee6', highlight: '#ffffff', effects: ['sheen'], level: M, description: 'Bright, soft tin with a mirror sheen' },
  Sb: { state: 'crystal', deep: '#5e6a66', base: '#9ba8a4', highlight: '#e2ebe8', effects: ['glint'], level: X, description: 'Flaky antimony crystals' },
  Ba: { state: 'crystal', deep: '#b5aa8c', base: '#f0e8d0', highlight: '#fffaf0', effects: ['glint'], level: X, description: 'Barite tablets, milky and heavy' },
  Nd: { state: 'powder', deep: '#5f6f9e', base: '#a9b8e0', highlight: '#e4ecff', effects: ['magnetic', 'dust'], level: P, description: 'Neodymium filings aligning to a magnetic field' },
  Ta: { state: 'metal', deep: '#3e545c', base: '#6a8a94', highlight: '#b8ccd2', effects: ['sheen'], level: M, description: 'Dense blue-grey tantalum' },
  W: { state: 'metal', deep: '#56544e', base: '#9a9890', highlight: '#d8d6ce', effects: ['granules', 'sheen'], level: M, description: 'Heavy tungsten granules' },
  Re: { state: 'metal', deep: '#52627a', base: '#8ca0b8', highlight: '#d8e2ee', effects: ['sheen'], level: M, description: 'Rhenium pellets' },
  Ir: { state: 'metal', deep: '#8e9282', base: '#d4d8c8', highlight: '#ffffff', effects: ['sheen', 'glint'], level: M, description: 'Dense, gleaming iridium' },
  Pt: { state: 'liquid', deep: '#9e978a', base: '#e8e2d5', highlight: '#ffffff', effects: ['sheen', 'shimmer'], level: L, description: 'Molten platinum with a pale metallic sheen' },
  Au: { state: 'liquid', deep: '#a8780e', base: '#f5c542', highlight: '#fff1a8', effects: ['shimmer', 'sheen'], level: L, description: 'Shimmering liquid gold' },
  Pb: { state: 'metal', deep: '#3a424e', base: '#6e7a8a', highlight: '#a4aebb', effects: ['blob'], level: M, description: 'Dull, heavy lead slumping in the vial' },
  Bi: { state: 'crystal', deep: '#6a3e86', base: '#c88ad4', highlight: '#f0c8ff', effects: ['iridescent', 'glint'], level: X, description: 'Iridescent bismuth hopper crystals' },
  U: { state: 'powder', deep: '#2f5a1e', base: '#6fae45', highlight: '#b8f27a', effects: ['glow', 'vapour'], level: P, description: 'Uranium oxide with a faint green glow' },
};

export type AppearanceInput = { symbol: string; vialColor: string };

/** Builds the appearance map for the given tradable records (accent = vialColor). */
export function buildAppearances(records: readonly AppearanceInput[]): Record<string, VialAppearance> {
  return Object.fromEntries(
    records.map(({ symbol, vialColor }) => {
      const entry = ENTRIES[symbol];
      if (!entry) throw new Error(`No vial appearance defined for ${symbol}`);
      return [symbol, { ...entry, accent: vialColor }];
    }),
  );
}

/** Appearance of every bundled tradable vial, keyed by symbol. */
export const VIAL_APPEARANCES: Readonly<Record<string, VialAppearance>> = buildAppearances(
  pricesData as AppearanceInput[],
);

export function appearanceFor(symbol: string): VialAppearance | undefined {
  return VIAL_APPEARANCES[symbol];
}

/** Raw entries, for tests and docs. */
export const APPEARANCE_ENTRIES: Readonly<Record<string, Entry>> = ENTRIES;

/** Deterministic 0–1 phase per element, used to stagger animation delays. */
export function phase(atomicNumber: number, salt = 0): number {
  return (((atomicNumber + salt * 17) * 0.6180339887) % 1 + 1) % 1;
}
