'use client';

// Shows the AccountProvider storage warning (Req 4.7). Renders nothing when
// storage is healthy.

import { useAccount } from './providers/AccountProvider';

export function StorageWarningBanner() {
  const { storageWarning, dismissStorageWarning } = useAccount();
  if (!storageWarning) return null;

  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-4 border-b border-ember/60 bg-crypt px-4 py-2 text-sm text-parchment"
    >
      <p>
        <span aria-hidden="true" className="text-ember">⚠ </span>
        {storageWarning}
      </p>
      <button
        type="button"
        onClick={dismissStorageWarning}
        aria-label="Dismiss storage warning"
        className="shrink-0 rounded px-2 py-0.5 text-candle underline hover:text-flame focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle"
      >
        Dismiss
      </button>
    </div>
  );
}

export default StorageWarningBanner;
