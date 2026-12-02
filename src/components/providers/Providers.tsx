'use client';

// Client boundary wrapping the app in session market state and persisted
// account state, so the server-rendered root layout can use both.

import type { ReactNode } from 'react';
import { MarketProvider } from './MarketProvider';
import { AccountProvider } from './AccountProvider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MarketProvider>
      <AccountProvider>{children}</AccountProvider>
    </MarketProvider>
  );
}

export default Providers;
