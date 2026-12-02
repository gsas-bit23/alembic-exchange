'use client';
// "Reset Account" action with a confirmation dialog (Req 3.9). The account is
// reset only when the user confirms; Cancel, Escape and the backdrop all
// dismiss without changes. The dialog is modal: focus starts on Cancel (the
// safe choice), Tab cycles within it, and focus returns to the trigger.
import { useEffect, useId, useRef, useState } from 'react';
import { useAccount } from './providers/AccountProvider';
import { STARTING_PURSE } from '@/lib/ledger';
import { formatPurse } from '@/lib/format';

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle';

export function ResetAccountButton() {
  const { reset } = useAccount();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    // The trigger stays mounted while the dialog is open; capture it for cleanup.
    const trigger = triggerRef.current;
    cancelRef.current?.focus();

    const focusables = () =>
      panel ? Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled])')) : [];

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      if (panel && !panel.contains(e.target as Node)) cancelRef.current?.focus();
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn);
      trigger?.focus();
    };
  }, [open]);

  const [announcement, setAnnouncement] = useState('');

  const confirm = () => {
    reset();
    setOpen(false);
    setAnnouncement(`Account reset. Your purse holds ${formatPurse(STARTING_PURSE)}.`);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`rounded border border-blood px-4 py-2 font-display text-blood hover:bg-blood/10 ${FOCUS}`}
      >
        Reset Account
      </button>
      <p aria-live="polite" role="status" className="sr-only" data-testid="reset-status">
        {announcement}
      </p>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-abyss/80 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          data-testid="reset-backdrop"
        >
          <div
            ref={panelRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            className="w-full max-w-md rounded-md border border-brass bg-crypt p-6 text-parchment shadow-glow"
          >
            <h2 id={titleId} className="font-display text-xl text-candle">
              Reset your account?
            </h2>
            <p id={descId} className="mt-3 text-bone">
              Your purse will be restored to {formatPurse(STARTING_PURSE)}, and every vial in
              your portfolio and every entry in your trade history will be poured away. This
              cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setOpen(false)}
                className={`rounded border border-brass px-4 py-2 text-parchment hover:bg-glass ${FOCUS}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirm}
                className={`rounded border border-blood bg-blood/15 px-4 py-2 font-display text-blood hover:bg-blood/25 ${FOCUS}`}
              >
                Reset account
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ResetAccountButton;
