'use client';
// Route enter animation (Req R3.5). Rendered by src/app/template.tsx, which
// Next.js re-mounts on every navigation, so each page fades/slides in.
//
// LCP-safe (mobile performance pass): the first page of a visit renders
// fully visible straight from the static HTML; only client-side navigations
// after that play the fade, so the initial LCP text is never held at opacity 0.
// Reduced motion: no initial offset, content appears immediately.
// No CSS filter here: a filter on an ancestor would re-anchor the fixed-position
// element drawer and reset dialog to this wrapper instead of the viewport.
import { useEffect, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EASE_OUT } from './easing';

/** True once the first route of this visit has mounted. */
let firstRouteMounted = false;

/** Test hook: forget that a route has mounted (simulates a fresh page load). */
export function resetPageTransitionForTests() {
  firstRouteMounted = false;
}

export function PageTransition({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion() ?? false;
  const animateIn = firstRouteMounted && !reduce;
  useEffect(() => {
    firstRouteMounted = true;
  }, []);
  return (
    <motion.div
      data-testid="page-transition"
      data-enter={animateIn ? 'animate' : 'static'}
      initial={animateIn ? { opacity: 0, y: 12 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.45, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}

export default PageTransition;
