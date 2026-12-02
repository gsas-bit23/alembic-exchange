import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountProvider, useAccount } from './AccountProvider';
import { StorageWarningBanner } from '../StorageWarningBanner';
import { STORAGE_KEY } from '@/lib/storage';
import { STARTING_PURSE } from '@/lib/ledger';

const wrapper = ({ children }: { children: ReactNode }) => (
  <AccountProvider>{children}</AccountProvider>
);

async function renderAccount() {
  const hook = renderHook(() => useAccount(), { wrapper });
  await waitFor(() => expect(hook.result.current.hydrated).toBe(true));
  return hook;
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('AccountProvider', () => {
  it('starts a first-time visitor with 10,000 crowns and empty portfolio (Req 3.1)', async () => {
    const { result } = await renderAccount();
    expect(result.current.purse).toBe(STARTING_PURSE);
    expect(result.current.portfolio).toEqual([]);
    expect(result.current.tradeHistory).toEqual([]);
    expect(result.current.storageWarning).toBeNull();
  });

  it('hydrates stored state after mount, not during first render', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ purse: 42, portfolio: [], tradeHistory: [] }),
    );
    const firstRenderPurses: number[] = [];
    const { result } = renderHook(
      () => {
        const ctx = useAccount();
        firstRenderPurses.push(ctx.purse);
        return ctx;
      },
      { wrapper },
    );
    expect(firstRenderPurses[0]).toBe(STARTING_PURSE);
    await waitFor(() => expect(result.current.purse).toBe(42));
  });

  it('persists after every transaction and survives a remount (Req 3.8)', async () => {
    const first = await renderAccount();
    act(() => {
      expect(first.result.current.buy('Cu', 10, 9.2)).toBeNull();
    });
    let stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(stored.portfolio).toEqual([{ symbol: 'Cu', qtyKg: 10, avgCostPerKg: 9.2 }]);

    act(() => {
      expect(first.result.current.sell('Cu', 4, 10)).toBeNull();
    });
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(stored.portfolio[0].qtyKg).toBe(6);
    expect(stored.tradeHistory).toHaveLength(2);
    first.unmount();

    const second = await renderAccount();
    expect(second.result.current.purse).toBeCloseTo(stored.purse);
    expect(second.result.current.portfolio).toEqual(stored.portfolio);
  });

  it('rejects invalid trades without changing state', async () => {
    const { result } = await renderAccount();
    let err: ReturnType<typeof result.current.buy> = null;
    act(() => {
      err = result.current.buy('Au', 1, 85_500);
    });
    expect(err).toMatchObject({ kind: 'InsufficientCrowns' });
    expect(result.current.validateSell('Au', 1)).toMatchObject({ kind: 'InsufficientHoldings' });
    act(() => {
      err = result.current.sell('Au', 1, 85_500);
    });
    expect(err).toMatchObject({ kind: 'InsufficientHoldings' });
    expect(result.current.purse).toBe(STARTING_PURSE);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('reset restores defaults and clears storage', async () => {
    const { result } = await renderAccount();
    act(() => {
      result.current.buy('Cu', 1, 9.2);
    });
    act(() => result.current.reset());
    expect(result.current.purse).toBe(STARTING_PURSE);
    expect(result.current.portfolio).toEqual([]);
    expect(result.current.tradeHistory).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('falls back to in-memory state with a warning when stored JSON is corrupt (Req 4.7)', async () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    const { result } = await renderAccount();
    expect(result.current.purse).toBe(STARTING_PURSE);
    expect(result.current.storageWarning).toMatch(/in memory/);

    act(() => {
      result.current.buy('Cu', 1, 9.2);
    });
    expect(result.current.portfolio).toHaveLength(1);
    // Writes are dropped in fallback mode, so the corrupt value is untouched.
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{not json');
  });

  it('warns and uses in-memory defaults when stored JSON has the wrong shape (Req 4.7)', async () => {
    const wrongShape = JSON.stringify({ purse: '10000', portfolio: {} });
    localStorage.setItem(STORAGE_KEY, wrongShape);
    const { result } = await renderAccount();
    expect(result.current.purse).toBe(STARTING_PURSE);
    expect(result.current.portfolio).toEqual([]);
    expect(result.current.storageWarning).toMatch(/unexpected shape/);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(wrongShape);
  });

  it('keeps trading in memory and warns when a save fails (Req 4.7)', async () => {
    const { result } = await renderAccount();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    act(() => {
      expect(result.current.buy('Cu', 1, 9.2)).toBeNull();
    });
    expect(result.current.portfolio).toHaveLength(1);
    expect(result.current.storageWarning).toMatch(/QuotaExceededError/);
  });
});

describe('StorageWarningBanner', () => {
  it('renders nothing when storage is healthy, and an alert on failure', async () => {
    const { unmount } = render(
      <AccountProvider>
        <StorageWarningBanner />
      </AccountProvider>,
    );
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    unmount();

    localStorage.setItem(STORAGE_KEY, '{not json');
    render(
      <AccountProvider>
        <StorageWarningBanner />
      </AccountProvider>,
    );
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/in memory/);
    act(() => screen.getByRole('button', { name: 'Dismiss storage warning' }).click());
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
