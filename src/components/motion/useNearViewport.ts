'use client';
// Reports when an element first comes near the viewport (mobile performance
// pass). Used to mount the animated layers of vial contents lazily: until
// then a vial shows a one-element static swatch of the same substance.
//
// One IntersectionObserver is shared by every caller (hundreds of vials →
// one observer). Once near, the element is unobserved and stays "near", so
// scrolling back and forth never re-mounts anything; off-screen pausing is
// still handled by usePauseOffscreen on the surrounding scene.
import { useEffect, useState, type RefObject } from 'react';

/** Mount a little before the element scrolls in, so motion is ready on arrival. */
export const NEAR_MARGIN = '200px';

let shared: IntersectionObserver | null = null;
let sharedCtor: typeof IntersectionObserver | null = null;
const listeners = new Map<Element, () => void>();

function observer(): IntersectionObserver {
  const Ctor = globalThis.IntersectionObserver;
  // Recreate if the global changed (tests swap in their own observer).
  if (!shared || sharedCtor !== Ctor) {
    sharedCtor = Ctor;
    shared = new Ctor(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) listeners.get(entry.target)?.();
        }
      },
      { rootMargin: NEAR_MARGIN },
    );
  }
  return shared;
}

/** True once `ref`'s element has been within NEAR_MARGIN of the viewport. */
export function useNearViewport(ref: RefObject<Element | null>, enabled = true): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || near || !el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = observer();
    listeners.set(el, () => setNear(true));
    io.observe(el);
    return () => {
      io.unobserve(el);
      listeners.delete(el);
    };
  }, [enabled, near, ref]);
  return near;
}

/** Number of elements currently waiting to come near (tests, diagnostics). */
export function pendingNearCount(): number {
  return listeners.size;
}
