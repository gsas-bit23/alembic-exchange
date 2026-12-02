'use client';
// Animated number counter (Req R3.4). Counts from `from` to `value` the first
// time it scrolls into view. Screen readers get the final value via an
// sr-only copy; the animated digits are aria-hidden. Reduced motion (or no
// IntersectionObserver) shows the final value immediately.
//
// Performance (R6): the in-flight digits are written straight to the DOM
// node from motion's onUpdate, so counting causes no React re-renders.
import { memo, useEffect, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';
import { EASE_OUT } from './easing';

export interface CountUpProps {
  value: number;
  from?: number;
  /** Formats the in-flight and final numbers. Defaults to an integer with separators. */
  format?: (n: number) => string;
  /** Seconds. */
  duration?: number;
  className?: string;
}

const defaultFormat = (n: number) => Math.round(n).toLocaleString('en-US');

function CountUpImpl({ value, from = 0, format = defaultFormat, duration = 1.6, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const digits = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const reduce = useReducedMotion() ?? false;
  const started = useRef(false);
  const formatRef = useRef(format);
  formatRef.current = format;

  useEffect(() => {
    const node = digits.current;
    if (!node || reduce || started.current) return;
    if (!inView) {
      // Park at the start value until the counter is on screen.
      node.textContent = formatRef.current(from);
      return;
    }
    started.current = true;
    const controls = animate(from, value, {
      duration,
      ease: EASE_OUT,
      onUpdate: (v) => {
        node.textContent = formatRef.current(v);
      },
    });
    return () => controls.stop();
  }, [inView, reduce, from, value, duration]);

  const final = format(value);
  return (
    <span ref={ref} className={className}>
      <span ref={digits} aria-hidden="true" data-testid="count-up-visual">
        {final}
      </span>
      <span className="sr-only">{final}</span>
    </span>
  );
}

export const CountUp = memo(CountUpImpl);

export default CountUp;
