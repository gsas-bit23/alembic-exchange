'use client';
// Simulated-market label shown next to every Live_Price (Req 2.5). Italic and
// in the violet `spirit` colour so it can't be mistaken for the price value,
// which uses upright `accent` (cyan) mono text (Req 7.4). Client component
// because it reads the label constant from the client-only MarketProvider module.
import { SIMULATED_MARKET_LABEL } from './providers/MarketProvider';

export interface SimulatedMarketLabelProps {
  className?: string;
}

export function SimulatedMarketLabel({ className }: SimulatedMarketLabelProps) {
  return (
    <span
      data-testid="simulated-market-label"
      className={['text-xs italic text-spirit', className].filter(Boolean).join(' ')}
    >
      {SIMULATED_MARKET_LABEL}
    </span>
  );
}

export default SimulatedMarketLabel;
