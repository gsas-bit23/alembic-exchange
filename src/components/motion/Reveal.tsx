'use client';
// Scroll-reveal primitives (Req R3.1, R3.2).
//
// <Reveal>        fades + lifts its content in the first time it scrolls into view.
// <Stagger>       reveals its <StaggerItem> children one after another.
//
// LCP-safe (mobile performance pass): the server HTML and first paint show
// the content fully visible, so text that is on screen at load is never held
// at opacity 0 while JavaScript loads. After hydration, content still *below*
// the viewport is hidden (invisible to the reader, since it is off screen)
// and then revealed as it scrolls in, so every section keeps its entrance.
//
// Reduced motion: content stays in its final state with no offset.
import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import { EASE_OUT } from './easing';

const MARGIN = '0px 0px -10% 0px';

type Phase = 'static' | 'armed' | 'shown';

/**
 * 'static' until hydration; 'armed' (hidden, instantly) if the element starts
 * below the viewport; 'shown' once it scrolls in.
 *
 * Positions come from IntersectionObserver entries, never from a synchronous
 * layout read (getBounding…Rect): reading layout during hydration forces a
 * synchronous full-page layout (measured at ~50ms unthrottled on the landing
 * page). Arming happens asynchronously, but only for elements that are off
 * screen, so it is never visible.
 */
function useRevealPhase(ref: React.RefObject<Element | null>, reduce: boolean): Phase {
  const [phase, setPhase] = useState<Phase>('static');
  useEffect(() => {
    const el = ref.current;
    if (reduce || !el || typeof IntersectionObserver === 'undefined') return;
    let armed = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        const viewportBottom = entry.rootBounds?.height ?? window.innerHeight;
        if (entry.isIntersecting) {
          // On screen at load: stays static. Scrolled in after arming: reveal.
          if (armed) setPhase('shown');
          io.disconnect();
        } else if (!armed && entry.boundingClientRect.top >= viewportBottom) {
          armed = true;
          setPhase('armed');
        }
      },
      { rootMargin: MARGIN },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, reduce]);
  return phase;
}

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
  const ref = useRef<HTMLElement>(null);
  const phase = useRevealPhase(ref, reduce);
  const Tag = motion[as] as ElementType;
  return (
    <Tag
      ref={ref}
      className={className}
      data-reveal={phase}
      initial={false}
      animate={phase === 'armed' ? { opacity: 0, y } : { opacity: 1, y: 0 }}
      transition={phase === 'armed' ? { duration: 0 } : { duration: 0.7, ease: EASE_OUT, delay }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

const container: Variants = {
  hidden: { transition: { duration: 0 } },
  show: (stagger: number) => ({ transition: { staggerChildren: stagger, delayChildren: 0.05 } }),
};

const item: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.98, transition: { duration: 0 } },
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
  const ref = useRef<HTMLElement>(null);
  const phase = useRevealPhase(ref, reduce);
  const Tag = motion[as] as ElementType;
  return (
    <Tag
      ref={ref}
      className={className}
      data-reveal={phase}
      variants={container}
      custom={stagger}
      initial={false}
      animate={phase === 'armed' ? 'hidden' : 'show'}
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
