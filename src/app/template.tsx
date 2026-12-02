// Re-mounted by Next.js on every route change, so each page plays the
// PageTransition enter animation (redesign Req R3.5).
import type { ReactNode } from 'react';
import { PageTransition } from '@/components/motion/PageTransition';

export default function Template({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
