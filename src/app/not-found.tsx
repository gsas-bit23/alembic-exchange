// 404 page (redesign Req R4): an empty vial in the spectral style, with
// routes back to the landing page and the exchange.
import type { Metadata } from 'next';
import { ArrowRight, Home } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { MotionLink } from '@/components/motion/MotionLink';

export const metadata: Metadata = {
  title: 'Vial not found — Alembic Exchange',
};

export default function NotFound() {
  return (
    <main>
      <PageHeader
        eyebrow="Error 404"
        title="This vial"
        accent="has evaporated."
        lead="The page you were looking for has drifted off into the fog. Try the shelf instead."
      >
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <MotionLink href="/exchange">
            Enter the exchange
            <ArrowRight aria-hidden="true" size={18} />
          </MotionLink>
          <MotionLink href="/" variant="secondary">
            <Home aria-hidden="true" size={17} className="text-spirit" />
            Back home
          </MotionLink>
        </div>
      </PageHeader>
      <div aria-hidden="true" className="container-page flex justify-center pb-10">
        <div className="relative h-48 w-20 rounded-t-lg rounded-b-[2rem] border border-line-strong bg-glass shadow-[0_0_60px_-10px_rgb(192_132_252/0.6)]">
          <span className="absolute -top-px left-1/2 h-2.5 w-3/4 -translate-x-1/2 rounded-b bg-line-strong" />
          <span className="absolute inset-x-0 bottom-0 h-4 rounded-b-[2rem] bg-spirit/40" />
          <span className="absolute bottom-3 left-1/3 size-1.5 animate-bubble rounded-full bg-spirit/80 motion-reduce:hidden" />
        </div>
      </div>
    </main>
  );
}
