// Portfolio & trade history page (Req 4.1–4.6, 3.9).
// Server component; interactivity lives in PortfolioClient.
import type { Metadata } from 'next';
import { PortfolioClient } from '@/components/PortfolioClient';

export const metadata: Metadata = {
  title: 'Portfolio — Alembic Exchange',
};

export default function PortfolioPage() {
  return (
    <main className="flex flex-col gap-4 px-2 py-4">
      <h1 className="text-center font-display text-3xl font-bold tracking-wide text-candle">
        Your Portfolio
      </h1>
      <p className="mx-auto max-w-2xl text-center text-bone">
        Every vial you hold, valued at the latest spirit-tick price.
      </p>
      <PortfolioClient />
    </main>
  );
}
