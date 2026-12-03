'use client';
// Feature cards (Req R2.4). Each card lifts on hover and a spectral glow
// follows the pointer (CSS variables --mx/--my set on pointer move, at most
// once per animation frame, R6).
import type { PointerEvent } from 'react';
import { motion } from 'motion/react';
import { Accessibility, Activity, Database, Ghost, LineChart, ShieldCheck } from 'lucide-react';
import { Reveal, Stagger, StaggerItem } from '../motion/Reveal';
import { HOVER_SPRING } from '../motion/easing';
import { LANDING_FACTS } from './landingData';

const FEATURES = [
  {
    icon: Database,
    tone: 'text-accent',
    title: 'Real reference prices',
    body: `${LANDING_FACTS.tradableCount} commodities priced per kilogram from USGS and EIA (public domain) and the World Bank Pink Sheet (CC BY 4.0).`,
  },
  {
    icon: Activity,
    tone: 'text-spirit',
    title: 'A market with a pulse',
    body: 'The Spirit_Tick random walk moves each price up to ±5% every 15–60 seconds, bounded between half and double its reference.',
  },
  {
    icon: LineChart,
    tone: 'text-gain',
    title: 'Live charts & fee preview',
    body: 'Every vial opens a drawer with a session price chart, reference vs live price and a 0.5% fee preview before you confirm.',
  },
  {
    icon: ShieldCheck,
    tone: 'text-accent',
    title: 'Private by design',
    body: 'No accounts, no server, no tracking. Your purse, holdings and history stay in this browser’s localStorage.',
  },
  {
    icon: Accessibility,
    tone: 'text-spirit',
    title: 'Built for every hand',
    body: 'Keyboard-walkable grid, focus-trapped drawer, polite trade announcements, WCAG AA colours and reduced-motion support.',
  },
  {
    icon: Ghost,
    tone: 'text-gain',
    title: 'A haunted atmosphere',
    body: 'Bubbling potions, drifting fog, glowing runes and an optional ambient lab drone, off until you ask for it.',
  },
] as const;

const pendingFrame = new WeakMap<HTMLElement, number>();

function trackPointer(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const { clientX, clientY } = e;
  if (pendingFrame.has(el)) return;
  pendingFrame.set(
    el,
    requestAnimationFrame(() => {
      pendingFrame.delete(el);
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${clientX - r.left}px`);
      el.style.setProperty('--my', `${clientY - r.top}px`);
    }),
  );
}

export function FeatureGrid() {
  return (
    <section aria-labelledby="features-heading" className="container-page lazy-section py-12 sm:py-20">
      <Reveal className="mx-auto mb-12 flex max-w-2xl flex-col items-center gap-3 text-center">
        <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-spirit">The apothecary</p>
        <h2 id="features-heading" className="font-display text-3xl font-semibold text-fg sm:text-4xl">
          Everything an alchemist-trader needs
        </h2>
        <p className="text-muted">A complete paper-trading loop, wrapped in a spellbook.</p>
      </Reveal>
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" stagger={0.07}>
        {FEATURES.map(({ icon: Icon, tone, title, body }) => (
          <StaggerItem key={title} className="h-full">
            <motion.article
              onPointerMove={trackPointer}
              whileHover={{ y: -6 }}
              transition={HOVER_SPRING}
              className="group relative h-full overflow-hidden rounded-2xl border border-line bg-surface/80 p-6 transition-[border-color,box-shadow] duration-300 hover:border-line-strong hover:shadow-spirit motion-reduce:transition-none"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
                style={{
                  background:
                    'radial-gradient(280px circle at var(--mx, 50%) var(--my, 0%), rgb(192 132 252 / 0.16), transparent 70%)',
                }}
              />
              <span className={`relative mb-5 grid size-11 place-items-center rounded-xl border border-line-strong bg-elevated ${tone}`}>
                <Icon aria-hidden="true" size={20} strokeWidth={1.7} />
              </span>
              <h3 className="relative mb-2 font-display text-lg font-semibold text-fg">{title}</h3>
              <p className="relative text-sm leading-relaxed text-muted">{body}</p>
            </motion.article>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

export default FeatureGrid;
