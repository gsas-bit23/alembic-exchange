// About / Credits page (Req 7.2, 7.3, 7.5). The colour-contrast table lives
// in README.md under "Accessibility".
// Server component: all content is derived from bundled data at build time.
// Sections reveal on scroll via the client <Reveal> primitive.
import type { Metadata } from 'next';
import pricesData from '@/data/prices.json';
import {
  CC_BY_4_URL,
  EIA_URL,
  USGS_URL,
  WORLD_BANK_ATTRIBUTION,
  WORLD_BANK_URL,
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
  const eia = summaries.find((s) => s.source === 'EIA Uranium Marketing Annual Report 2025');
  const feePercent = (FEE_RATE * 100).toLocaleString('en-US', { maximumFractionDigits: 2 });

  return (
    <main className="text-fg">
      <PageHeader
        eyebrow="Credits & data sources"
        title="About"
        accent="Alembic Exchange"
        lead="What this market is and where every price comes from."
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
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-elevated/50 p-4">
            <h3 className="font-display text-lg font-semibold text-fg">
              EIA Uranium Marketing Annual Report 2025
            </h3>
            <p className="text-muted">
              The uranium reference price comes from the U.S. Energy Information Administration.
              EIA data is in the <strong className="text-fg">public domain</strong>; no
              attribution is legally required, but it is given here for transparency.
            </p>
            <p>
              <a href={EIA_URL} className={LINK}>
                EIA Uranium Marketing Annual Report (U.S. Energy Information Administration)
              </a>
            </p>
            {eia && <SourceDetails summary={eia} />}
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
