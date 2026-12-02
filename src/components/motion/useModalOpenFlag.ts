'use client';
// While a modal (element drawer, reset dialog) is open, sets
// `data-modal-open` on <html>. globals.css pauses the page's animations
// behind it, so the backdrop blur is not recomputed every frame.
import { useEffect } from 'react';

let openCount = 0;

export function useModalOpenFlag(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    openCount++;
    root.setAttribute('data-modal-open', '');
    return () => {
      openCount = Math.max(0, openCount - 1);
      if (openCount === 0) root.removeAttribute('data-modal-open');
    };
  }, [open]);
}
