// About / Credits page (Req 7.2, 7.3, 7.5; contrast note per design, Req 6.1).
// Server component: all content is derived from bundled data at build time.
import type { Metadata } from 'next';
import pricesData from '@/data/prices.json';
import { NIGHT_BG } from '@/lib/contrast';
import {
  CC_BY_4_URL,
  USGS_URL,
  WORLD_BANK_ATTRIBUTION,
  WORLD_BANK_URL,
  contrastMatrix,
  summarizeSources,
} from '@/lib/credits';
import { FEE_RATE, STARTING_PURSE } from '@/lib/ledger';
import type { PriceRecord } from '@/lib/types';

export const metadata: Metadata = {
  title: 'About & Credits — Alembic Exchange',
  description:
    'About the Alembic Exchange paper-trading simulation, its price data sources and attributions.',
};

const LINK =
  'text-candle underline underline-offset-4 hover:text-flame focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle';
const H2 = 'font-display text-2xl font-bold tracking-wide text-candle';
const SECTION = 'flex flex-col gap-3 rounded-lg border border-soot bg-crypt p-5';

const records = pricesData as PriceRecord[];

export default function AboutPage() {
  const summaries = summarizeSources(records);
  const usgs = summaries.find((s) => s.source === 'USGS Mineral Commodity Summaries 2026');
  const worldBank = summaries.find((s) => s.source === 'World Bank Pink Sheet');
  const contrast = contrastMatrix();
  const feePercent = (FEE_RATE * 100).toLocaleString('en-US', { maximumFractionDigits: 2 });

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 text-parchment">
      <h1 className="text-center font-display text-3xl font-bold tracking-wide text-candle">
        About Alembic Exchange
      </h1>

      <section aria-labelledby="about-app" className={SECTION}>
        <h2 id="about-app" className={H2}>
          About the app
        </h2>
        <p>
          Alembic Exchange is a haunted alchemist&apos;s market for <strong>paper trading</strong>{' '}
          element and mineral commodities. No real money is involved: you trade with fictional
          gold crowns (◈), pegged 1:1 to the US dollar, starting with ◈{' '}
          {STARTING_PURSE.toLocaleString('en-US')}.
        </p>
        <ul className="list-disc space-y-1 pl-6 text-bone">
          <li>
            Prices start from real reference prices (USD per kg) and then move in a{' '}
            <strong>simulated market</strong>: the Spirit_Tick random walk changes each live price
            by at most ±5% per tick and keeps it between 50% and 200% of its reference price.
          </li>
          <li>Every buy and sell pays a {feePercent}% trading fee.</li>
          <li>
            Your purse, portfolio and trade history are stored only in this browser&apos;s
            localStorage. Nothing is sent to a server.
          </li>
        </ul>
      </section>

      <section aria-labelledby="credits" className={SECTION}>
        <h2 id="credits" className={H2}>
          Data sources &amp; credits
        </h2>

        <div className="flex flex-col gap-2">
          <h3 className="font-display text-lg text-parchment">
            USGS Mineral Commodity Summaries 2026
          </h3>
          <p className="text-bone">
            Mineral and minor-metal reference prices come from the U.S. Geological Survey. USGS
            data is in the <strong>public domain</strong>; no attribution is legally required, but
            it is given here for transparency.
          </p>
          <p>
            <a href={USGS_URL} className={LINK}>
              USGS Mineral Commodity Summaries (National Minerals Information Center)
            </a>
          </p>
          {usgs && <SourceDetails summary={usgs} />}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="font-display text-lg text-parchment">World Bank Pink Sheet</h3>
          <p className="text-bone">
            Exchange-traded metal and fertiliser reference prices come from the World Bank
            commodity price data (CC BY 4.0, attribution required):
          </p>
          <p data-testid="world-bank-attribution" className="text-parchment">
            {WORLD_BANK_ATTRIBUTION}
          </p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <a href={WORLD_BANK_URL} className={LINK}>
              World Bank commodity markets (Pink Sheet)
            </a>
            <a href={CC_BY_4_URL} className={LINK}>
              Creative Commons Attribution 4.0 licence
            </a>
          </p>
          {worldBank && <SourceDetails summary={worldBank} />}
        </div>
      </section>

      <section aria-labelledby="contrast" className={SECTION}>
        <h2 id="contrast" className={H2}>
          Accessibility: colour contrast
        </h2>
        <p className="text-bone">
          Every text colour is checked against the darkest-allowed page background ({NIGHT_BG}).
          WCAG AA requires at least 4.5:1.
        </p>
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Text colour contrast ratios against {NIGHT_BG}</caption>
          <thead>
            <tr className="border-b border-soot text-ash">
              <th scope="col" className="py-2 pr-3 font-normal">
                Colour
              </th>
              <th scope="col" className="py-2 pr-3 font-normal">
                Used for
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                Contrast
              </th>
            </tr>
          </thead>
          <tbody>
            {contrast.map((row) => (
              <tr key={row.token} className="border-b border-soot/60">
                <th scope="row" className="py-2 pr-3 font-normal" style={{ color: row.hex }}>
                  {row.token} <span className="font-mono">{row.hex}</span>
                </th>
                <td className="py-2 pr-3 text-bone">{row.role}</td>
                <td className="py-2 text-right font-mono text-parchment">
                  {row.ratio.toFixed(2)}:1 {row.ratio >= 4.5 ? 'AA' : 'below AA'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

function SourceDetails({ summary }: { summary: ReturnType<typeof summarizeSources>[number] }) {
  if (summary.count === 0) return null;
  return (
    <details className="text-sm text-bone">
      <summary className="cursor-pointer text-parchment focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle">
        {summary.count} commodities
        {summary.latestAsOf && <>, prices as of {summary.latestAsOf}</>}
      </summary>
      <p className="mt-1">
        {summary.commodities.map((c) => `${c.name} (${c.symbol})`).join(', ')}
      </p>
    </details>
  );
}
