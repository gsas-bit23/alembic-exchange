'use client';
// Pauses every CSS animation inside an element while it is off screen
// (redesign spec R6). Sets `data-offscreen` on the element, which
// globals.css turns into `animation-play-state: paused` for its subtree.
// One IntersectionObserver per scene, not per animated element.
import { useEffect, useRef } from 'react';

export function usePauseOffscreen<T extends HTMLElement>(rootMargin = '120px') {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.removeAttribute('data-offscreen');
        else el.setAttribute('data-offscreen', '');
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return ref;
}
