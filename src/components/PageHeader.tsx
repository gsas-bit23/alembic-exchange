'use client';
// Shared header band for inner pages (/exchange, /portfolio, /about, 404):
// spectral backdrop, eyebrow pill, gradient-accented h1 and lead text,
// revealed with a short staggered entrance (Req R4).
import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EASE_OUT } from './motion/easing';
import { SpectralBackdrop } from './motion/SpectralBackdrop';

export interface PageHeaderProps {
  eyebrow: string;
  title: ReactNode;
  /** Highlighted second part of the title, in gradient text. */
  accent?: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ eyebrow, title, accent, lead, children }: PageHeaderProps) {
  const reduce = useReducedMotion() ?? false;
  const enter = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: EASE_OUT, delay },
  });
  return (
    <header className="relative isolate overflow-hidden pt-14 pb-10 sm:pt-20 sm:pb-12">
      <SpectralBackdrop variant="page" />
      <div className="container-page relative flex flex-col items-center gap-4 text-center">
        <motion.p
          {...enter(0)}
          className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface/70 px-3 py-1 text-xs font-medium text-muted backdrop-blur"
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-gain shadow-[0_0_8px_var(--color-gain)]" />
          {eyebrow}
        </motion.p>
        <motion.h1
          {...enter(0.06)}
          className="max-w-3xl font-display text-4xl font-semibold tracking-tight text-fg sm:text-5xl"
        >
          {title}
          {accent && (
            <>
              {' '}
              <span className="text-gradient animate-sheen motion-reduce:animate-none">{accent}</span>
            </>
          )}
        </motion.h1>
        {lead && (
          <motion.p {...enter(0.12)} className="max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            {lead}
          </motion.p>
        )}
        {children && <motion.div {...enter(0.18)}>{children}</motion.div>}
      </div>
    </header>
  );
}

export default PageHeader;
