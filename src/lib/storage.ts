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
 * Returns `defaultAccount()` only when no entry exists (first visit).
 * Throws `StorageError` when storage is unreachable, the JSON is corrupt, or
 * the parsed value does not have the AccountState shape (Req 4.7).
 * Satisfies Req 3.1, 3.8, 4.7.
 */
export function loadAccount(): AccountState {
  let parsed: unknown;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    // No stored data yet → first visit, start fresh
    if (raw === null) {
      return defaultAccount();
    }

    parsed = JSON.parse(raw);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown error while loading account.';
    const storageError: StorageError = {
      kind: 'StorageError',
      message: `Failed to load account: ${message}`,
    };
    throw storageError;
  }

  // Valid JSON but wrong shape (corrupt or mismatched data) → signal a warning
  if (!isValidAccountShape(parsed)) {
    const storageError: StorageError = {
      kind: 'StorageError',
      message: 'Failed to load account: stored data has an unexpected shape.',
    };
    throw storageError;
  }

  return parsed;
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
