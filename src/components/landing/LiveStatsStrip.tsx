'use client';
// Stats strip under the hero (Req R2.2): facts about the market with numbers
// that count up when scrolled into view, plus a live "ticks this session" cell.
// Performance (R6): only <TickCount> reads the market, so a tick re-renders
// one number; the counters are memoised and count without React renders.
import { CountUp } from '../motion/CountUp';
import { Stagger, StaggerItem } from '../motion/Reveal';
import { useMarket } from '../providers/MarketProvider';
import { LANDING_FACTS } from './landingData';

interface Stat {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  tone: string;
}

const STATS: Stat[] = [
  { label: 'Elements on the shelf', value: LANDING_FACTS.elementCount, tone: 'text-fg' },
  { label: 'Tradable potion vials', value: LANDING_FACTS.tradableCount, tone: 'text-accent' },
  { label: 'Starting purse', value: LANDING_FACTS.startingPurse, prefix: '◈ ', tone: 'text-spirit' },
  { label: 'Fee per trade', value: LANDING_FACTS.feePercent, suffix: '%', decimals: 1, tone: 'text-gain' },
];

/** History points beyond each symbol's opening price = spirit ticks so far. */
function TickCount() {
  const { priceHistory } = useMarket();
  const ticks = Object.values(priceHistory).reduce((n, h) => n + Math.max(h.length - 1, 0), 0);
  return <>{ticks.toLocaleString('en-US')}</>;
}

// Formatters created once, so memoised CountUps keep stable props.
const FORMATS = STATS.map((s) => fmt(s.decimals, s.prefix, s.suffix));

function fmt(decimals = 0, prefix = '', suffix = '') {
  return (n: number) =>
    `${prefix}${n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
}

export function LiveStatsStrip() {
  return (
    <section aria-label="Market at a glance" className="container-page relative z-10 -mt-10">
      <Stagger
        as="dl"
        className="card-glass glass-blur grid grid-cols-2 overflow-hidden rounded-2xl md:grid-cols-5"
        stagger={0.07}
      >
        {STATS.map((s, i) => (
          <StaggerItem key={s.label} className="flex flex-col gap-1 p-5 ring-[0.5px] ring-line ring-inset sm:p-6">
            <dt className="text-xs font-medium uppercase tracking-wider text-faint">{s.label}</dt>
            <dd className={`font-mono text-2xl font-medium sm:text-3xl ${s.tone}`}>
              <CountUp value={s.value} format={FORMATS[i]} />
            </dd>
          </StaggerItem>
        ))}
        <StaggerItem className="col-span-2 flex flex-col gap-1 p-5 ring-[0.5px] ring-line ring-inset sm:p-6 md:col-span-1">
          <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-faint">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inset-0 animate-ping-soft rounded-full bg-accent motion-reduce:animate-none" />
              <span className="relative size-2 rounded-full bg-accent" />
            </span>
            Spirit ticks this session
          </dt>
          <dd className="font-mono text-2xl font-medium text-fg sm:text-3xl" data-testid="stat-ticks">
            <TickCount />
          </dd>
        </StaggerItem>
      </Stagger>
    </section>
  );
}

export default LiveStatsStrip;
