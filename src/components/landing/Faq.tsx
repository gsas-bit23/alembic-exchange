'use client';
// FAQ accordion (Req R2.6). Disclosure buttons with aria-expanded /
// aria-controls. Performance (R6): nothing animates height. The panel fades
// and slides in (opacity/transform) and the items below glide to their new
// place with position-only layout animations, which motion runs as transforms.
import { useId, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { Reveal, Stagger, StaggerItem } from '../motion/Reveal';
import { EASE_OUT } from '../motion/easing';
import { FAQ } from './landingData';

function FaqItem({ q, a, defaultOpen = false }: { q: string; a: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const panelId = `${id}-panel`;
  const buttonId = `${id}-button`;
  return (
    <motion.div
      layout="position"
      transition={{ layout: { duration: 0.35, ease: EASE_OUT } }}
      className={`rounded-2xl border bg-surface/80 transition-colors duration-300 motion-reduce:transition-none ${
        open ? 'border-line-strong shadow-spirit' : 'border-line hover:border-line-strong'
      }`}
    >
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left font-display text-base font-semibold text-fg focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {q}
          <motion.span
            aria-hidden="true"
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            className="grid size-7 shrink-0 place-items-center rounded-full border border-line-strong text-accent"
          >
            <Plus size={15} />
          </motion.span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            key="panel"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
          >
            <p className="px-5 pb-5 text-sm leading-relaxed text-muted">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function Faq() {
  return (
    <section aria-labelledby="faq-heading" className="container-page lazy-section py-12 sm:py-20">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <Reveal className="flex flex-col gap-3">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">Whispered questions</p>
          <h2 id="faq-heading" className="font-display text-3xl font-semibold text-fg sm:text-4xl">
            Frequently asked
          </h2>
          <p className="text-muted">
            Still curious? The About page lists every data source and licence.
          </p>
        </Reveal>
        <LayoutGroup>
          <Stagger className="flex flex-col gap-3" stagger={0.06}>
            {FAQ.map((item, i) => (
              <StaggerItem key={item.q}>
                <FaqItem q={item.q} a={item.a} defaultOpen={i === 0} />
              </StaggerItem>
            ))}
          </Stagger>
        </LayoutGroup>
      </div>
    </section>
  );
}

export default Faq;
