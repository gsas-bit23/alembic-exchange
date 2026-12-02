// Decorative haunted-lab backdrop (redesign Req R1.5, R2.1): drifting fog,
// glowing orbs (gradient mesh), rising potion bubbles and glowing alchemical
// runes. Pure CSS animation, aria-hidden, no client JS. Under reduced motion
// every layer is static (motion-reduce classes + the globals.css media block).
import type { CSSProperties } from 'react';

/** Simple alchemical glyphs drawn as SVG so they never depend on font coverage. */
const RUNES = {
  // Fire: upward triangle.
  fire: <path d="M12 3 L21 20 H3 Z" />,
  // Water: downward triangle.
  water: <path d="M3 4 H21 L12 21 Z" />,
  // Air: upward triangle with a bar.
  air: (
    <>
      <path d="M12 3 L21 20 H3 Z" />
      <path d="M6.5 13.5 H17.5" />
    </>
  ),
  // Sun / gold: circle with a central point.
  sun: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </>
  ),
  // Mercury: horns, circle and cross.
  mercury: (
    <>
      <path d="M8 3.5 A4 4 0 0 0 16 3.5" />
      <circle cx="12" cy="10.5" r="4" />
      <path d="M12 14.5 V21 M9 18 H15" />
    </>
  ),
  // Salt: circle with a horizontal bar.
  salt: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12 H20.5" />
    </>
  ),
} as const;

export type RuneName = keyof typeof RUNES;

export function Rune({ name, className, style }: { name: RuneName; className?: string; style?: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
    >
      {RUNES[name]}
    </svg>
  );
}

// Deterministic layouts (no Math.random) so server and client HTML match.
const BUBBLES = [
  { left: '6%', size: 6, delay: '0s', duration: '13s' },
  { left: '14%', size: 10, delay: '4s', duration: '16s' },
  { left: '23%', size: 5, delay: '8s', duration: '12s' },
  { left: '35%', size: 8, delay: '2s', duration: '18s' },
  { left: '47%', size: 4, delay: '6s', duration: '11s' },
  { left: '58%', size: 9, delay: '10s', duration: '17s' },
  { left: '67%', size: 6, delay: '1s', duration: '14s' },
  { left: '76%', size: 11, delay: '7s', duration: '19s' },
  { left: '85%', size: 5, delay: '3s', duration: '12s' },
  { left: '93%', size: 7, delay: '9s', duration: '15s' },
] as const;

const RUNE_LAYOUT: { name: RuneName; top: string; left: string; size: number; delay: string }[] = [
  { name: 'sun', top: '14%', left: '6%', size: 34, delay: '0s' },
  { name: 'mercury', top: '68%', left: '9%', size: 28, delay: '1.4s' },
  { name: 'air', top: '22%', left: '88%', size: 30, delay: '2.2s' },
  { name: 'water', top: '74%', left: '84%', size: 26, delay: '0.8s' },
  { name: 'fire', top: '46%', left: '48%', size: 22, delay: '3s' },
  { name: 'salt', top: '8%', left: '62%', size: 24, delay: '1.9s' },
];

export interface SpectralBackdropProps {
  /** Fewer layers for compact page headers. */
  variant?: 'hero' | 'page';
}

export function SpectralBackdrop({ variant = 'hero' }: SpectralBackdropProps) {
  const hero = variant === 'hero';
  return (
    <div aria-hidden="true" data-testid="spectral-backdrop" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="bg-grid absolute inset-0" />

      {/* Glowing orbs: a slow gradient mesh in cyan, violet and toxic green. */}
      <div className="absolute -top-32 left-[8%] size-[28rem] animate-drift rounded-full bg-accent/20 blur-3xl motion-reduce:animate-none" />
      <div
        className="absolute -top-10 right-[4%] size-[32rem] animate-drift rounded-full bg-spirit/20 blur-3xl motion-reduce:animate-none"
        style={{ animationDelay: '-7s' }}
      />
      {hero && (
        <div
          className="absolute bottom-[-12rem] left-[38%] size-[26rem] animate-drift rounded-full bg-gain/10 blur-3xl motion-reduce:animate-none"
          style={{ animationDelay: '-13s' }}
        />
      )}

      {/* Drifting fog banks along the floor of the scene. */}
      <div className="fog-layer absolute inset-x-[-20%] bottom-[-10%] h-2/3 animate-fog motion-reduce:animate-none" />
      <div
        className="fog-layer absolute inset-x-[-25%] bottom-[-20%] h-1/2 animate-fog opacity-70 motion-reduce:animate-none"
        style={{ animationDelay: '-19s', animationDirection: 'alternate-reverse' }}
      />

      {/* Glowing runes. */}
      {(hero ? RUNE_LAYOUT : RUNE_LAYOUT.slice(0, 3)).map((r) => (
        <Rune
          key={r.name}
          name={r.name}
          className="absolute animate-rune text-spirit motion-reduce:animate-none"
          style={{ top: r.top, left: r.left, width: r.size, height: r.size, animationDelay: r.delay }}
        />
      ))}

      {/* Potion bubbles rising through the scene. */}
      {(hero ? BUBBLES : BUBBLES.slice(0, 5)).map((b, i) => (
        <span
          key={b.left}
          className={`absolute -bottom-4 animate-rise rounded-full border motion-reduce:hidden ${
            i % 3 === 0 ? 'border-gain/50 bg-gain/15' : i % 3 === 1 ? 'border-accent/50 bg-accent/15' : 'border-spirit/50 bg-spirit/15'
          }`}
          style={{
            left: b.left,
            width: b.size,
            height: b.size,
            animationDelay: b.delay,
            animationDuration: b.duration,
          }}
        />
      ))}

      {/* Fade into the page below. */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-ink/80" />
    </div>
  );
}

export default SpectralBackdrop;
