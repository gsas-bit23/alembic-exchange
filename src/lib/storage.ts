// Persistence layer for Alembic Exchange.
// Wraps localStorage with structured error handling.
// See design.md "Ledger design" and requirements 3.1, 3.8, 3.9, 4.7.

import type { AccountState, StorageError } from './types';
import { defaultAccount } from './ledger';

// ─── Constants ────────────────────────────────────────────────────────────────

export const STORAGE_KEY = 'alembic-exchange:v1:account';

// ─── Shape validation ─────────────────────────────────────────────────────────

/**
 * Returns true if the parsed value has the required AccountState shape:
 * { purse: number, portfolio: array, tradeHistory: array }.
 * Does not deep-validate every nested field — just enough to avoid a crash.
 */
function isValidAccountShape(value: unknown): value is AccountState {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.purse === 'number' &&
    Array.isArray(obj.portfolio) &&
    Array.isArray(obj.tradeHistory)
  );
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Serialises and writes the account state to localStorage.
 * Throws `StorageError` on any failure (e.g. private browsing quota, SSR).
 * Satisfies Req 3.8.
 */
export function saveAccount(account: AccountState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown error while saving account.';
    const storageError: StorageError = {
      kind: 'StorageError',
      message: `Failed to save account: ${message}`,
    };
    throw storageError;
  }
}

/**
 * Reads and deserialises the account state from localStorage.
 * Returns `defaultAccount()` when no entry exists or the shape is invalid.
 * Throws `StorageError` on unexpected errors (e.g. JSON parse failure after
 * confirming storage is reachable).
 * Satisfies Req 3.1, 3.8, 3.9.
 */
export function loadAccount(): AccountState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    // No stored data yet → first visit, start fresh
    if (raw === null) {
      return defaultAccount();
    }

    const parsed: unknown = JSON.parse(raw);

    // Guard against corrupt / mismatched data
    if (!isValidAccountShape(parsed)) {
      return defaultAccount();
    }

    return parsed;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown error while loading account.';
    const storageError: StorageError = {
      kind: 'StorageError',
      message: `Failed to load account: ${message}`,
    };
    throw storageError;
  }
}

/**
 * Removes the stored account from localStorage and returns a fresh default state.
 * Throws `StorageError` on failure.
 * Satisfies Req 3.9, 4.7.
 */
export function resetAccount(): AccountState {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return defaultAccount();
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown error while resetting account.';
    const storageError: StorageError = {
      kind: 'StorageError',
      message: `Failed to reset account: ${message}`,
    };
    throw storageError;
  }
}
