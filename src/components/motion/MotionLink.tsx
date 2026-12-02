'use client';
// Call-to-action links with a spring hover lift and glow (Req R3.3).
// `primary` is the ghostly-cyan button, `secondary` the violet glass one.
// MotionConfig reducedMotion="user" disables the lift under reduced motion.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { HOVER_SPRING } from './easing';

const MotionNextLink = motion.create(Link);

const BASE =
  'group inline-flex items-center justify-center gap-2 rounded-xl font-display font-semibold whitespace-nowrap transition-[background-color,border-color,box-shadow] duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent';

const VARIANTS = {
  primary: 'bg-accent text-on-accent shadow-accent hover:bg-accent-bright hover:shadow-[0_14px_50px_-8px_rgb(34_211_238/0.7)]',
  secondary: 'border border-line-strong bg-raised/70 text-fg backdrop-blur hover:border-spirit/60 hover:shadow-spirit',
} as const;

const SIZES = {
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
} as const;

export interface MotionLinkProps {
  href: string;
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  className?: string;
}

export function MotionLink({ href, children, variant = 'primary', size = 'lg', className }: MotionLinkProps) {
  return (
    <MotionNextLink
      href={href}
      className={[BASE, VARIANTS[variant], SIZES[size], className].filter(Boolean).join(' ')}
      whileHover={{ y: -3 }}
      whileTap={{ y: 0, scale: 0.98 }}
      transition={HOVER_SPRING}
    >
      {children}
    </MotionNextLink>
  );
}

export default MotionLink;
