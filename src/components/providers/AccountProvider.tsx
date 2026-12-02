'use client';

// AccountProvider — client-side owner of purse, portfolio and trade history.
//
// - Hydrates from localStorage via `loadAccount` inside `useEffect`, never
//   during the first render, so server and client HTML match.
// - Every mutation goes through the pure functions in `src/lib/ledger.ts`.
// - The next state is persisted with `saveAccount` after every transaction.
// - If storage fails (unavailable, corrupt, quota), a warning is exposed via
//   `storageWarning` and the session continues on in-memory state.
//
// Requirements: 3.1, 3.8, 4.7

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  defaultAccount,
  executeBuy,
  executeSell,
  validateBuy as ledgerValidateBuy,
  validateSell as ledgerValidateSell,
} from '@/lib/ledger';
import { loadAccount, resetAccount, saveAccount } from '@/lib/storage';
import type {
  AccountState,
  LedgerError,
  PortfolioItem,
  StorageError,
  TradeRecord,
} from '@/lib/types';

export interface AccountContextValue {
  purse: number;
  portfolio: PortfolioItem[];
  tradeHistory: TradeRecord[];
  /** False until the stored account has been read on mount. */
  hydrated: boolean;
  /** Set when localStorage failed; the session is running in memory. */
  storageWarning: string | null;
  /** Returns the ledger error that would block this buy, or null if valid. */
  validateBuy: (symbol: string, qtyKg: number, pricePerKg: number) => LedgerError | null;
  /** Returns the ledger error that would block this sell, or null if valid. */
  validateSell: (symbol: string, qtyKg: number) => LedgerError | null;
  /** Executes a buy. Returns the blocking error (state unchanged) or null on success. */
  buy: (symbol: string, qtyKg: number, pricePerKg: number) => LedgerError | null;
  /** Executes a sell. Returns the blocking error (state unchanged) or null on success. */
  sell: (symbol: string, qtyKg: number, pricePerKg: number) => LedgerError | null;
  /** Restores the default account. The caller is responsible for the confirm dialog (Req 3.9). */
  reset: () => void;
  dismissStorageWarning: () => void;
}

const AccountContext = createContext<AccountContextValue | null>(null);

const FALLBACK_SUFFIX = 'Your account is being kept in memory for this session and may be lost on reload.';

function isStorageError(err: unknown): err is StorageError {
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { kind?: unknown }).kind === 'StorageError'
  );
}

function warningFrom(err: unknown): string {
  const detail = isStorageError(err)
    ? err.message
    : err instanceof Error
      ? err.message
      : 'Browser storage is unavailable.';
  return `${detail} ${FALLBACK_SUFFIX}`;
}

export function AccountProvider({ children }: { children: ReactNode }) {
  // First render always uses the default account (identical on server and client).
  const [account, setAccount] = useState<AccountState>(defaultAccount);
  const [hydrated, setHydrated] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // Synchronous mirror of `account` so consecutive actions in one event
  // handler see each other's results.
  const accountRef = useRef<AccountState>(account);
  // False once loading failed: further writes are dropped (in-memory mode).
  const storageUsableRef = useRef(true);

  useEffect(() => {
    let loaded: AccountState;
    try {
      loaded = loadAccount();
    } catch (err) {
      storageUsableRef.current = false;
      loaded = defaultAccount();
      setStorageWarning(warningFrom(err));
    }
    accountRef.current = loaded;
    setAccount(loaded);
    setHydrated(true);
  }, []);

  const commit = useCallback((next: AccountState) => {
    accountRef.current = next;
    setAccount(next);
    if (!storageUsableRef.current) return;
    try {
      saveAccount(next);
    } catch (err) {
      setStorageWarning(warningFrom(err));
    }
  }, []);

  const validateBuy = useCallback(
    (symbol: string, qtyKg: number, pricePerKg: number) =>
      ledgerValidateBuy(accountRef.current, symbol, qtyKg, pricePerKg),
    [],
  );

  const validateSell = useCallback(
    (symbol: string, qtyKg: number) =>
      ledgerValidateSell(accountRef.current, symbol, qtyKg),
    [],
  );

  const buy = useCallback(
    (symbol: string, qtyKg: number, pricePerKg: number) => {
      const current = accountRef.current;
      const error = ledgerValidateBuy(current, symbol, qtyKg, pricePerKg);
      if (error) return error;
      commit(executeBuy(current, symbol, qtyKg, pricePerKg));
      return null;
    },
    [commit],
  );

  const sell = useCallback(
    (symbol: string, qtyKg: number, pricePerKg: number) => {
      const current = accountRef.current;
      const error = ledgerValidateSell(current, symbol, qtyKg);
      if (error) return error;
      commit(executeSell(current, symbol, qtyKg, pricePerKg));
      return null;
    },
    [commit],
  );

  const reset = useCallback(() => {
    let fresh: AccountState;
    if (storageUsableRef.current) {
      try {
        fresh = resetAccount();
      } catch (err) {
        fresh = defaultAccount();
        setStorageWarning(warningFrom(err));
      }
    } else {
      fresh = defaultAccount();
    }
    accountRef.current = fresh;
    setAccount(fresh);
  }, []);

  const dismissStorageWarning = useCallback(() => setStorageWarning(null), []);

  const value = useMemo<AccountContextValue>(
    () => ({
      purse: account.purse,
      portfolio: account.portfolio,
      tradeHistory: account.tradeHistory,
      hydrated,
      storageWarning,
      validateBuy,
      validateSell,
      buy,
      sell,
      reset,
      dismissStorageWarning,
    }),
    [account, hydrated, storageWarning, validateBuy, validateSell, buy, sell, reset, dismissStorageWarning],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error('useAccount must be used inside <AccountProvider>.');
  }
  return ctx;
}
