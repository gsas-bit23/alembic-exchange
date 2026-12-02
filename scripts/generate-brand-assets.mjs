// Generates the Rune Sigil brand files from src/lib/runeSigil.ts:
//   src/app/icon.svg            favicon (simple variant, 16–32px tabs)
//   src/app/icon1.png           32×32 PNG fallback (Next links one file per name,
//                               so the fallback needs its own: icon1)
//   src/app/apple-icon.png      180×180 (detailed variant, opaque ink tile)
//   src/app/opengraph-image.png 1200×630 social card
//   src/app/opengraph-image.alt.txt
// PNGs are rendered with headless Google Chrome (no npm dependency).
// Run: node scripts/generate-brand-assets.mjs   (Node ≥ 23.6 for .ts imports)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { sigilSvg } from '../src/lib/runeSigil.ts';

const root = path.resolve(import.meta.dirname, '..');
const app = path.join(root, 'src/app');
const tmp = mkdtempSync(path.join(tmpdir(), 'brand-'));
const INK = '#060a1a';
const CHROME = process.env.CHROME ?? 'google-chrome';

function render(html, width, height, out) {
  const file = path.join(tmp, `${path.basename(out)}.html`);
  writeFileSync(file, html);
  execFileSync(CHROME, [
    '--headless=new', '--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--default-background-color=00000000', `--window-size=${width},${height}`,
    `--screenshot=${out}`, pathToFileURL(file).href,
  ], { stdio: 'ignore' });
  console.log('wrote', path.relative(root, out));
}

const page = (body, w, h) =>
  `<!doctype html><html><head><style>html,body{margin:0;width:${w}px;height:${h}px;background:transparent;overflow:hidden}</style></head><body>${body}</body></html>`;

// 1. Favicon SVG: simple variant on a rounded ink tile so it reads on light tab bars too.
const favicon = sigilSvg({ variant: 'simple', size: 32, background: INK, idPrefix: 'fav' });
writeFileSync(path.join(app, 'icon.svg'), favicon);
console.log('wrote src/app/icon.svg');

// 2. 32px PNG fallback.
render(page(favicon, 32, 32), 32, 32, path.join(app, 'icon1.png'));

// 3. Apple touch icon: opaque (iOS fills transparency with black), detailed variant.
render(
  page(`<div style="width:180px;height:180px;background:${INK};display:grid;place-items:center">${sigilSvg({ variant: 'detailed', size: 150, idPrefix: 'ap' })}</div>`, 180, 180),
  180, 180, path.join(app, 'apple-icon.png'),
);

// 4. Open Graph card.
const font = (pkg, file) => pathToFileURL(path.join(root, 'node_modules/@fontsource', pkg, 'files', file)).href;
const og = `
<style>
@font-face{font-family:"Inter Tight";font-weight:600;src:url(${font('inter-tight', 'inter-tight-latin-600-normal.woff2')})}
@font-face{font-family:"Inter";font-weight:400;src:url(${font('inter', 'inter-latin-400-normal.woff2')})}
@font-face{font-family:"Geist Mono";font-weight:500;src:url(${font('geist-mono', 'geist-mono-latin-500-normal.woff2')})}
.card{position:relative;width:1200px;height:630px;overflow:hidden;font-family:Inter;color:#f1ecff;
  background:radial-gradient(60% 70% at 18% 20%,rgb(34 211 238/.18),transparent 70%),
             radial-gradient(55% 70% at 85% 30%,rgb(192 132 252/.22),transparent 70%),
             linear-gradient(180deg,#060a1a,#0c0d26 55%,#110b2e)}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgb(192 132 252/.07) 1px,transparent 1px),linear-gradient(90deg,rgb(192 132 252/.07) 1px,transparent 1px);background-size:48px 48px}
.row{position:absolute;inset:0;display:flex;align-items:center;gap:64px;padding:0 88px}
h1{font:600 78px/1.02 "Inter Tight";letter-spacing:-.03em;margin:0 0 22px}
.g{background:linear-gradient(100deg,#22d3ee,#67e8f9 35%,#c084fc 75%);-webkit-background-clip:text;color:transparent}
p{font-size:28px;line-height:1.4;color:#b9b2dc;margin:0 0 30px;max-width:620px}
.tag{font:500 20px "Geist Mono";color:#22d3ee;letter-spacing:.16em;text-transform:uppercase}
.sig{flex:none;filter:drop-shadow(0 0 40px rgb(192 132 252/.45))}
</style>
<div class="card"><div class="grid"></div><div class="row">
<div class="sig">${sigilSvg({ variant: 'detailed', size: 360, idPrefix: 'og' })}</div>
<div><div class="tag">Kiroween 2026 · paper trading</div>
<h1 style="margin-top:18px">Alembic<br><span class="g">Exchange</span></h1>
<p>Trade the periodic table as glowing potion vials, with real reference prices and fictional gold crowns.</p></div>
</div></div>`;
render(page(og, 1200, 630), 1200, 630, path.join(app, 'opengraph-image.png'));
writeFileSync(
  path.join(app, 'opengraph-image.alt.txt'),
  'Alembic Exchange: the Rune Sigil logo beside the text "Trade the periodic table as glowing potion vials".\n',
);
console.log('wrote src/app/opengraph-image.alt.txt');
