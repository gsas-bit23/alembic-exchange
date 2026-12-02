// Exchange: the 118-vial shelf, element drawer and portfolio summary
// (Req 1.1, 5.3). Server component; interactivity lives in ExchangeClient.
import type { Metadata } from 'next';
import { ExchangeClient } from '@/components/ExchangeClient';
import { PageHeader } from '@/components/PageHeader';

export const metadata: Metadata = {
  title: 'Exchange — Alembic Exchange',
  description: 'The full shelf of 118 elemental vials. Select a glowing vial to inspect and trade it.',
};

export default function ExchangePage() {
  return (
    <main>
      <PageHeader
        eyebrow="Simulated market · prices move every few seconds"
        title="The Alembic"
        accent="Exchange"
        lead="Browse the shelf of elemental vials. Select a glowing vial, or move with the arrow keys and press Enter, to inspect its price and trade with your gold crowns."
      />
      <div className="container-page flex flex-col gap-6">
        <ExchangeClient />
      </div>
    </main>
  );
}
