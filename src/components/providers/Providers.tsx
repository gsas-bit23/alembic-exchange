'use client';
// Client boundary wrapping the app in session market state and persisted
// account state, so the server-rendered root layout can use both.
// MotionConfig makes every motion/react animation honour the OS
// prefers-reduced-motion setting (transforms and layout animations are skipped).
import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { MarketProvider } from './MarketProvider';
import { AccountProvider } from './AccountProvider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <MarketProvider>
        <AccountProvider>{children}</AccountProvider>
      </MarketProvider>
    </MotionConfig>
  );
}

export default Providers;
