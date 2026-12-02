'use client';
// Client body of the portfolio page: holdings table, reset action and the
// trade history slot. Lives under the root layout's providers.
import { PortfolioTable } from './PortfolioTable';
import { ResetAccountButton } from './ResetAccountButton';
import { SimulatedMarketLabel } from './SimulatedMarketLabel';
import { TradeHistory } from './TradeHistory';

export function PortfolioClient() {
  return (
    <div className="flex w-full flex-col gap-8">
      <section aria-labelledby="holdings-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="holdings-heading" className="font-display text-2xl font-semibold text-fg">
            Your Vials
          </h2>
          <ResetAccountButton />
        </div>
        <SimulatedMarketLabel />
        <PortfolioTable />
      </section>

      <div data-testid="trade-history-slot">
        <TradeHistory />
      </div>
    </div>
  );
}

export default PortfolioClient;
