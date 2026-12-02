// Portfolio & trade history page (Req 4.1–4.6, 3.9).
// Server component; interactivity lives in PortfolioClient.
import type { Metadata } from 'next';
import { PortfolioClient } from '@/components/PortfolioClient';
import { PageHeader } from '@/components/PageHeader';

export const metadata: Metadata = {
  title: 'Portfolio — Alembic Exchange',
};

export default function PortfolioPage() {
  return (
    <main>
      <PageHeader
        eyebrow="Valued at the latest spirit tick"
        title="Your"
        accent="Portfolio"
        lead="Every vial you hold, its average cost and unrealised P&L, plus the full ledger of your trades."
      />
      <div className="container-page">
        <PortfolioClient />
      </div>
    </main>
  );
}
