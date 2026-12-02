'use client';
// Closing call to action (Req R2.7): a glowing spectral-bordered card with
// fog and runes, pointing to the exchange and the credits. The scene pauses
// while off screen; the orb is a gradient, not a blur filter (R6).
import { ArrowRight, BookOpen } from 'lucide-react';
import { MotionLink } from '../motion/MotionLink';
import { Reveal } from '../motion/Reveal';
import { Rune } from '../motion/SpectralBackdrop';
import { usePauseOffscreen } from '../motion/usePauseOffscreen';
import { LANDING_FACTS } from './landingData';

export function FinalCta() {
  const ref = usePauseOffscreen<HTMLElement>();
  return (
    <section ref={ref} aria-labelledby="cta-heading" className="container-page py-16 sm:py-24">
      <Reveal
        y={40}
        className="border-gradient relative isolate overflow-hidden rounded-3xl px-6 py-16 text-center shadow-[0_40px_120px_-40px_rgb(34_211_238/0.45)] sm:px-12"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="fog-layer absolute inset-x-[-20%] bottom-[-30%] h-full animate-fog will-change-transform motion-reduce:animate-none" />
          <div
            className="orb absolute -top-40 left-1/2 size-[30rem] -translate-x-1/2"
            style={{ ['--orb' as string]: 'rgb(192 132 252 / 0.2)' }}
          />
          <Rune name="sun" className="absolute top-8 left-8 size-10 animate-rune text-accent motion-reduce:animate-none" />
          <Rune
            name="mercury"
            className="absolute right-10 bottom-8 size-10 animate-rune text-spirit motion-reduce:animate-none"
            style={{ animationDelay: '1.5s' }}
          />
        </div>
        <p className="mb-3 font-mono text-xs font-medium uppercase tracking-[0.2em] text-gain">The cauldron is warm</p>
        <h2 id="cta-heading" className="mx-auto max-w-2xl font-display text-3xl font-semibold text-fg sm:text-5xl">
          Your purse of{' '}
          <span className="text-gradient animate-sheen motion-reduce:animate-none">
            ◈ {LANDING_FACTS.startingPurse.toLocaleString('en-US')}
          </span>{' '}
          is waiting.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted">
          Step up to the shelf, uncork a vial and see whether your alchemy turns copper into gold.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <MotionLink href="/exchange">
            Enter the exchange
            <ArrowRight aria-hidden="true" size={18} />
          </MotionLink>
          <MotionLink href="/about" variant="secondary">
            <BookOpen aria-hidden="true" size={17} className="text-spirit" />
            Data & credits
          </MotionLink>
        </div>
      </Reveal>
    </section>
  );
}

export default FinalCta;
