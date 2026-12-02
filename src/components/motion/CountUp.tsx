'use client';
// Animated number counter (Req R3.4). Counts from `from` to `value` the first
// time it scrolls into view. Screen readers get the final value via an
// sr-only copy; the animated digits are aria-hidden. Reduced motion (or no
// IntersectionObserver) shows the final value immediately.
import { useEffect, useRef, useState } from 'react';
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

export function CountUp({ value, from = 0, format = defaultFormat, duration = 1.6, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const reduce = useReducedMotion() ?? false;
  const [shown, setShown] = useState(value);
  const started = useRef(false);

  useEffect(() => {
    if (reduce || started.current) return;
    if (!inView) {
      // Park at the start value until the counter is on screen.
      setShown(from);
      return;
    }
    started.current = true;
    const controls = animate(from, value, {
      duration,
      ease: EASE_OUT,
      onUpdate: (v) => setShown(v),
    });
    return () => controls.stop();
  }, [inView, reduce, from, value, duration]);

  const final = format(value);
  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true" data-testid="count-up-visual">
        {reduce ? final : format(shown)}
      </span>
      <span className="sr-only">{final}</span>
    </span>
  );
}

export default CountUp;
