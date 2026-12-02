// About / Credits page (Req 7.2, 7.3, 7.5; contrast note per design, Req 6.1).
// Server component: all content is derived from bundled data at build time.
// Sections reveal on scroll via the client <Reveal> primitive.
import type { Metadata } from 'next';
import pricesData from '@/data/prices.json';
import { BACKGROUNDS, BASE_BG } from '@/lib/contrast';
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
import { PageHeader } from '@/components/PageHeader';
import { Reveal } from '@/components/motion/Reveal';

export const metadata: Metadata = {
  title: 'About & Credits — Alembic Exchange',
  description:
    'About the Alembic Exchange paper-trading simulation, its price data sources and attributions.',
};

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent';
const LINK = `rounded text-accent underline decoration-accent/40 underline-offset-4 hover:text-accent-bright hover:decoration-accent-bright ${FOCUS}`;
const H2 = 'font-display text-2xl font-semibold tracking-tight text-fg';
const SECTION = 'card-glass flex flex-col gap-4 rounded-2xl p-6 sm:p-8';

const records = pricesData as PriceRecord[];

export default function AboutPage() {
  const summaries = summarizeSources(records);
  const usgs = summaries.find((s) => s.source === 'USGS Mineral Commodity Summaries 2026');
  const worldBank = summaries.find((s) => s.source === 'World Bank Pink Sheet');
  const contrast = contrastMatrix();
  const feePercent = (FEE_RATE * 100).toLocaleString('en-US', { maximumFractionDigits: 2 });

  return (
    <main className="text-fg">
      <PageHeader
        eyebrow="Credits, sources & accessibility"
        title="About"
        accent="Alembic Exchange"
        lead="What this market is, where every price comes from, and how the spectral palette stays readable."
      />
      <div className="container-page flex max-w-3xl flex-col gap-6">
        <Reveal as="section" aria-labelledby="about-app" className={SECTION}>
          <h2 id="about-app" className={H2}>
            About the app
          </h2>
          <p className="leading-relaxed">
            Alembic Exchange is a haunted alchemist&apos;s market for <strong>paper trading</strong>{' '}
            element and mineral commodities. No real money is involved: you trade with fictional
            gold crowns (◈), pegged 1:1 to the US dollar, starting with ◈{' '}
            {STARTING_PURSE.toLocaleString('en-US')}.
          </p>
          <ul className="list-disc space-y-2 pl-6 text-muted marker:text-spirit">
            <li>
              Prices start from real reference prices (USD per kg) and then move in a{' '}
              <strong className="text-fg">simulated market</strong>: the Spirit_Tick random walk
              changes each live price by at most ±5% per tick and keeps it between 50% and 200% of
              its reference price.
            </li>
            <li>Every buy and sell pays a {feePercent}% trading fee.</li>
            <li>
              Your purse, portfolio and trade history are stored only in this browser&apos;s
              localStorage. Nothing is sent to a server.
            </li>
          </ul>
        </Reveal>

        <Reveal as="section" aria-labelledby="credits-heading" id="credits" className={SECTION}>
          <h2 id="credits-heading" className={H2}>
            Data sources &amp; credits
          </h2>
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-elevated/50 p-4">
            <h3 className="font-display text-lg font-semibold text-fg">
              USGS Mineral Commodity Summaries 2026
            </h3>
            <p className="text-muted">
              Mineral and minor-metal reference prices come from the U.S. Geological Survey. USGS
              data is in the <strong className="text-fg">public domain</strong>; no attribution is
              legally required, but it is given here for transparency.
            </p>
            <p>
              <a href={USGS_URL} className={LINK}>
                USGS Mineral Commodity Summaries (National Minerals Information Center)
              </a>
            </p>
            {usgs && <SourceDetails summary={usgs} />}
          </div>
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-elevated/50 p-4">
            <h3 className="font-display text-lg font-semibold text-fg">World Bank Pink Sheet</h3>
            <p className="text-muted">
              Exchange-traded metal and fertiliser reference prices come from the World Bank
              commodity price data (CC BY 4.0, attribution required):
            </p>
            <p data-testid="world-bank-attribution" className="font-medium text-fg">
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
        </Reveal>

        <Reveal as="section" aria-labelledby="contrast-heading" id="contrast" className={SECTION}>
          <h2 id="contrast-heading" className={H2}>
            Accessibility: colour contrast
          </h2>
          <p className="text-muted">
            Every text colour is checked against the page background ({BASE_BG}) and against every
            other surface up to the lightest panel ({BACKGROUNDS[BACKGROUNDS.length - 1]}). WCAG AA
            requires at least 4.5:1; the last column is the worst case.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Text colour contrast ratios against {BASE_BG} and the lowest across all surfaces
              </caption>
              <thead>
                <tr className="border-b border-line text-faint">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Colour
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Used for
                  </th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">
                    On {BASE_BG}
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Lowest
                  </th>
                </tr>
              </thead>
              <tbody>
                {contrast.map((row) => (
                  <tr key={row.token} className="border-b border-line/60">
                    <th scope="row" className="py-2 pr-3 font-medium whitespace-nowrap" style={{ color: row.hex }}>
                      {row.token} <span className="font-mono">{row.hex}</span>
                    </th>
                    <td className="py-2 pr-3 text-muted">{row.role}</td>
                    <td className="py-2 pr-3 text-right font-mono text-fg">{row.ratio.toFixed(2)}:1</td>
                    <td className="py-2 text-right font-mono text-fg">
                      {row.minRatio.toFixed(2)}:1 {row.minRatio >= 4.5 ? 'AA' : 'below AA'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </div>
    </main>
  );
}

function SourceDetails({ summary }: { summary: ReturnType<typeof summarizeSources>[number] }) {
  if (summary.count === 0) return null;
  return (
    <details className="text-sm text-muted">
      <summary className={`cursor-pointer rounded font-medium text-fg ${FOCUS}`}>
        {summary.count} commodities
        {summary.latestAsOf && <>, prices as of {summary.latestAsOf}</>}
      </summary>
      <p className="mt-2 leading-relaxed">
        {summary.commodities.map((c) => `${c.name} (${c.symbol})`).join(', ')}
      </p>
    </details>
  );
}
