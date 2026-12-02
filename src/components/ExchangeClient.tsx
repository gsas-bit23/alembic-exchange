'use client';
// Interactive part of the exchange page: vial grid, element drawer wiring and the
// portfolio summary. Shows the static skeleton until mounted so the server
// HTML has meaningful content before client JS runs (Req 10.4).
import { useCallback, useState, useSyncExternalStore } from 'react';
import { MarketVialGrid } from './VialGrid';
import { VialGridSkeleton } from './VialGridSkeleton';
import { ElementDrawer } from './ElementDrawer';
import { PortfolioSummary } from './PortfolioSummary';
import type { ElementInfo } from '@/lib/types';

const noopSubscribe = () => () => {};
/** False during SSR and hydration, true once running on the client. */
function useMounted(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

export function ExchangeClient() {
  const mounted = useMounted();
  const [openSymbol, setOpenSymbol] = useState<string | null>(null);
  // Keep the last symbol while the drawer slides closed.
  const [drawerSymbol, setDrawerSymbol] = useState<string | null>(null);

  const handleOpen = useCallback((element: ElementInfo) => {
    setOpenSymbol(element.symbol);
    setDrawerSymbol(element.symbol);
  }, []);
  const handleClose = useCallback(() => setOpenSymbol(null), []);

  if (!mounted) return <VialGridSkeleton />;

  return (
    <>
      <MarketVialGrid onOpen={handleOpen} />
      <PortfolioSummary />
      <ElementDrawer symbol={drawerSymbol} open={openSymbol !== null} onClose={handleClose} />
    </>
  );
}

export default ExchangeClient;
