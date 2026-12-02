'use client';
// Shows the AccountProvider storage warning (Req 4.7). Renders nothing when
// storage is healthy.
import { TriangleAlert } from 'lucide-react';
import { useAccount } from './providers/AccountProvider';

export function StorageWarningBanner() {
  const { storageWarning, dismissStorageWarning } = useAccount();
  if (!storageWarning) return null;
  return (
    <div role="alert" className="border-b border-loss/40 bg-surface">
      <div className="container-page flex items-start justify-between gap-4 py-2.5 text-sm text-fg">
        <p className="flex items-start gap-2">
          <TriangleAlert aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-loss" />
          {storageWarning}
        </p>
        <button
          type="button"
          onClick={dismissStorageWarning}
          aria-label="Dismiss storage warning"
          className="shrink-0 rounded px-2 py-0.5 font-medium text-accent underline underline-offset-4 hover:text-accent-bright focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

export default StorageWarningBanner;
