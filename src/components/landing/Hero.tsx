'use client';
// Landing hero (Req R2.1): eyebrow, headline, sub-headline, primary and
// secondary CTA over the spectral backdrop (fog, glowing orbs, rising
// bubbles, runes), with a cluster of floating live-priced vials.
// Performance (R6): only the price labels subscribe to the market, so a tick
// re-renders five <span>s, not the hero; entrances animate opacity/transform
// only; the vial cluster pauses its CSS loops while off screen.
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { memo, useRef } from 'react';
import { useMarket } from '../providers/MarketProvider';
import { formatLivePrice } from '@/lib/format';
import { EASE_OUT } from '../motion/easing';
import { MotionLink } from '../motion/MotionLink';
import { SpectralBackdrop } from '../motion/SpectralBackdrop';
import { usePauseOffscreen } from '../motion/usePauseOffscreen';
import { HERO_SYMBOLS, LANDING_FACTS } from './landingData';
import elementsData from '@/data/elements.json';
import type { ElementInfo } from '@/lib/types';

const ELEMENTS = elementsData as unknown as ElementInfo[];
const HERO_ELEMENTS = HERO_SYMBOLS.map((s) => ELEMENTS.find((e) => e.symbol === s)).filter(
  (e): e is ElementInfo => e !== undefined,
);

/** The only market subscriber in the hero: one live price label. */
function HeroPrice({ symbol }: { symbol: string }) {
  const { livePrice } = useMarket();
  const price = livePrice(symbol);
  return <>{price === undefined ? '—' : formatLivePrice(price)}</>;
}

const TILTS = ['-8deg', '5deg', '-3deg', '7deg', '-5deg'];
const OFFSETS = ['mt-10', 'mt-0', 'mt-16', 'mt-4', 'mt-12'];

const HeroVials = memo(function HeroVials() {
  const ref = usePauseOffscreen<HTMLUListElement>();
  return (
    <ul ref={ref} aria-label="Sample live vial prices" className="flex items-start justify-center gap-2 sm:gap-5">
      {HERO_ELEMENTS.map((el, i) => {
        const symbol = el.symbol;
        return (
          <li
            key={symbol}
            className={`${OFFSETS[i]} animate-float will-change-transform motion-reduce:animate-none`}
            style={{ animationDelay: `${i * -1.1}s`, ['--tilt' as string]: TILTS[i] }}
          >
            <div
              className="relative flex h-36 w-12 flex-col items-center justify-end overflow-hidden rounded-t-lg rounded-b-[1.75rem] border border-line-strong bg-glass sm:h-48 sm:w-16"
              style={{ boxShadow: `0 0 40px -6px ${el.vialColor}aa, inset 0 0 20px -8px ${el.vialColor}` }}
            >
              <span aria-hidden="true" className="absolute -top-px left-1/2 h-2 w-3/4 -translate-x-1/2 rounded-b bg-line-strong" />
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-3/5 overflow-hidden opacity-80"
                style={{
                  backgroundColor: el.vialColor,
                  backgroundImage: 'linear-gradient(180deg, rgb(255 255 255 / 0.28), transparent 50%)',
                }}
              >
                <span className="absolute inset-x-0 top-0 h-1.5 animate-liquid bg-fg/40 motion-reduce:animate-none" />
                <span className="absolute bottom-1 left-1/4 size-1.5 animate-bubble rounded-full bg-fg/70 motion-reduce:hidden" />
                <span
                  className="absolute bottom-1 left-2/3 size-1 animate-bubble rounded-full bg-fg/70 motion-reduce:hidden"
                  style={{ animationDelay: '1.6s' }}
                />
              </span>
              <span className="relative mb-3 rounded bg-ink/75 px-1.5 font-display text-lg font-semibold text-fg">
                {symbol}
              </span>
            </div>
            <p className="mt-2 text-center">
              <span className="sr-only">{el.name}: </span>
              <span className="-mx-4 block rounded-md bg-ink/70 px-1 font-mono text-[0.65rem] whitespace-nowrap text-accent">
                <HeroPrice symbol={symbol} />
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
});

export function Hero() {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const vialsY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 120]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -40]);

  const enter = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18, scale: 0.985 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { duration: 0.8, ease: EASE_OUT, delay },
  });

  return (
    <section
      ref={ref}
      aria-labelledby="hero-heading"
      className="relative isolate -mt-px overflow-hidden pt-16 pb-24 sm:pt-24 sm:pb-32"
    >
      <SpectralBackdrop />
      <div className="container-page relative grid items-center gap-14 lg:grid-cols-[1.15fr_1fr]">
        <motion.div style={{ y: copyY }} className="flex flex-col items-start gap-6">
          <motion.p
            {...enter(0)}
            className="glass-blur inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface/80 px-3 py-1 text-xs font-medium text-muted"
          >
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inset-0 animate-ping-soft rounded-full bg-gain motion-reduce:animate-none" />
              <span className="relative size-2 rounded-full bg-gain" />
            </span>
            Kiroween 2026 · a haunted paper-trading market
          </motion.p>
          <motion.h1
            id="hero-heading"
            {...enter(0.08)}
            className="font-display text-5xl leading-[1.02] font-semibold tracking-tight text-fg sm:text-6xl lg:text-7xl"
          >
            <span className="sr-only">Alembic Exchange: </span>
            Brew a fortune from{' '}
            <span className="text-gradient animate-sheen motion-reduce:animate-none">the periodic table.</span>
          </motion.h1>
          <motion.p {...enter(0.16)} className="max-w-xl text-lg leading-relaxed text-muted">
            Alembic Exchange is an alchemist’s market where {LANDING_FACTS.tradableCount} real
            element and mineral commodities glow on a shelf of potion vials. Buy and sell them at
            live, spirit-driven prices with ◈ {LANDING_FACTS.startingPurse.toLocaleString('en-US')}{' '}
            in fictional gold crowns. No sign-up, no real money.
          </motion.p>
          <motion.div {...enter(0.24)} className="flex flex-wrap items-center gap-3">
            <MotionLink href="/exchange">
              Enter the exchange
              <ArrowRight aria-hidden="true" size={18} className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" />
            </MotionLink>
            <MotionLink href="#how-it-works" variant="secondary">
              <Sparkles aria-hidden="true" size={17} className="text-spirit" />
              How it works
            </MotionLink>
          </motion.div>
        </motion.div>

        <motion.div
          style={{ y: vialsY }}
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: EASE_OUT, delay: 0.2 }}
          className="relative"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 -bottom-6 h-28 rounded-[50%]"
            style={{ background: 'radial-gradient(closest-side, rgb(192 132 252 / 0.25), transparent)' }}
          />
          <HeroVials />
        </motion.div>
      </div>
    </section>
  );
}

export default Hero;
