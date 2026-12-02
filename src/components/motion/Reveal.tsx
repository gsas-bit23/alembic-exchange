'use client';
// Scroll-reveal primitives (Req R3.1, R3.2).
//
// <Reveal>        fades + lifts its content in the first time it scrolls into view.
// <Stagger>       reveals its <StaggerItem> children one after another.
//
// Reduced motion: content renders in its final state with no offset.
import type { ElementType, ReactNode } from 'react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import { EASE_OUT } from './easing';

const VIEWPORT = { once: true, margin: '0px 0px -10% 0px' } as const;

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Seconds to wait before starting. */
  delay?: number;
  /** Vertical offset in px to rise from. */
  y?: number;
  as?: 'div' | 'section' | 'li' | 'header' | 'article';
  id?: string;
  'aria-labelledby'?: string;
  'aria-label'?: string;
}

export function Reveal({ children, className, delay = 0, y = 24, as = 'div', ...rest }: RevealProps) {
  const reduce = useReducedMotion() ?? false;
  const Tag = motion[as] as ElementType;
  return (
    <Tag
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.7, ease: EASE_OUT, delay }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

const container: Variants = {
  hidden: {},
  show: (stagger: number) => ({ transition: { staggerChildren: stagger, delayChildren: 0.05 } }),
};

const item: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE_OUT } },
};

export interface StaggerProps {
  children: ReactNode;
  className?: string;
  /** Seconds between children. */
  stagger?: number;
  as?: 'div' | 'ul' | 'ol' | 'dl';
  'aria-label'?: string;
}

export function Stagger({ children, className, stagger = 0.08, as = 'div', ...rest }: StaggerProps) {
  const reduce = useReducedMotion() ?? false;
  const Tag = motion[as] as ElementType;
  return (
    <Tag
      className={className}
      variants={container}
      custom={stagger}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={VIEWPORT}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export interface StaggerItemProps {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'li' | 'article';
}

export function StaggerItem({ children, className, as = 'div' }: StaggerItemProps) {
  const Tag = motion[as] as ElementType;
  return (
    <Tag className={className} variants={item}>
      {children}
    </Tag>
  );
}
