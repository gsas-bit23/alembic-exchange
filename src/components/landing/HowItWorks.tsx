'use client';
// "How it works" (Req R2.3): four numbered steps joined by a glowing line
// that draws itself as the section scrolls into view.
import { motion, useReducedMotion } from 'motion/react';
import { Coins, FlaskConical, LineChart, ScrollText } from 'lucide-react';
import { Reveal, Stagger, StaggerItem } from '../motion/Reveal';
import { EASE_OUT } from '../motion/easing';
import { LANDING_FACTS } from './landingData';

const STEPS = [
  {
    icon: Coins,
    title: 'Claim your purse',
    body: `Arrive with ◈ ${LANDING_FACTS.startingPurse.toLocaleString('en-US')} in gold crowns. No sign-up: your purse lives in this browser.`,
  },
  {
    icon: FlaskConical,
    title: 'Pick a glowing vial',
    body: `Browse all ${LANDING_FACTS.elementCount} elements. The ${LANDING_FACTS.tradableCount} lit vials hold real commodities; corked ones explain why they are sealed.`,
  },
  {
    icon: LineChart,
    title: 'Trade the spirit tick',
    body: 'Open a vial to see its reference price, live chart and fee preview, then buy or sell by the kilogram.',
  },
  {
    icon: ScrollText,
    title: 'Read your ledger',
    body: 'Track holdings, average cost and unrealised P&L on the portfolio page, with a searchable trade history.',
  },
] as const;

export function HowItWorks() {
  const reduce = useReducedMotion() ?? false;
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="container-page lazy-section py-24 sm:py-32">
      <Reveal className="mx-auto mb-14 flex max-w-2xl flex-col items-center gap-3 text-center">
        <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">The ritual</p>
        <h2 id="how-heading" className="font-display text-3xl font-semibold text-fg sm:text-4xl">
          How it works
        </h2>
        <p className="text-muted">Four steps from empty-handed to a shelf of potions.</p>
      </Reveal>

      <div className="relative">
        <motion.div
          aria-hidden="true"
          className="absolute top-7 right-[12%] left-[12%] hidden h-px origin-left bg-gradient-to-r from-accent via-spirit to-gain lg:block"
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: '0px 0px -20% 0px' }}
          transition={{ duration: 1.4, ease: EASE_OUT, delay: 0.2 }}
        />
        <Stagger as="ol" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" stagger={0.12}>
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <StaggerItem as="li" key={title} className="relative flex flex-col items-center gap-4 text-center">
              <span className="relative grid size-14 place-items-center rounded-2xl border border-line-strong bg-surface text-accent shadow-[0_0_30px_-6px_rgb(34_211_238/0.6)]">
                <Icon aria-hidden="true" size={24} strokeWidth={1.6} />
                <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-spirit font-mono text-xs font-semibold text-on-accent">
                  {i + 1}
                </span>
              </span>
              <h3 className="font-display text-lg font-semibold text-fg">{title}</h3>
              <p className="max-w-xs text-sm leading-relaxed text-muted">{body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

export default HowItWorks;
