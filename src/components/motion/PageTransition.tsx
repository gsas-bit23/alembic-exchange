'use client';
// Route enter animation (Req R3.5). Rendered by src/app/template.tsx, which
// Next.js re-mounts on every navigation, so each page fades/slides in.
// Reduced motion: no initial offset, content appears immediately.
// No CSS filter here: a filter on an ancestor would re-anchor the fixed-position
// element drawer and reset dialog to this wrapper instead of the viewport.
import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EASE_OUT } from './easing';

export function PageTransition({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      data-testid="page-transition"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.45, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}

export default PageTransition;
