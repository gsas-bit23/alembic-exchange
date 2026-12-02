// Rune Sigil logo: the alchemical gold/sun sign inside a ring of runes, in
// ghostly cyan → potion violet. Geometry lives in src/lib/runeSigil.ts (shared
// with the favicon / OG generator), with three levels of detail picked from
// `size` so it stays crisp from 16px to 256px.
//
// Animated mode (header): the rune ring turns slowly and the glow breathes.
// Built as stacked HTML layers so both are compositor-only (transform on the
// ring layer, opacity on the glow layer) instead of repainting the SVG each
// frame. Reduced motion: motion-reduce classes + the global media block.
import { useId, type CSSProperties } from 'react';
import { sigilGeometry, SIGIL_COLORS, variantForSize, type SigilGeometry } from '@/lib/runeSigil';

export interface RuneSigilProps {
  /** Rendered size in px; also selects the level of detail. */
  size?: number;
  /** Slow ring rotation + glow pulse (header). */
  animated?: boolean;
  /** Accessible name. Omit for a decorative logo next to a visible wordmark. */
  title?: string;
  className?: string;
}

function Gradients({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-stroke`} x1="12" y1="10" x2="88" y2="90" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={SIGIL_COLORS.cyanBright} />
        <stop offset="0.45" stopColor={SIGIL_COLORS.cyan} />
        <stop offset="1" stopColor={SIGIL_COLORS.violet} />
      </linearGradient>
    </defs>
  );
}

function Ring({ g, stroke }: { g: SigilGeometry; stroke: string }) {
  return (
    <g fill="none" stroke={stroke} strokeLinecap="round" strokeLinejoin="round" data-part="ring">
      {g.rings.map((ring) => (
        <circle key={ring.r} cx="50" cy="50" r={ring.r} strokeWidth={ring.strokeWidth} />
      ))}
      {g.runes.length > 0 && <path d={g.runes.join(' ')} strokeWidth={g.runeStrokeWidth} />}
    </g>
  );
}

function Core({ g, stroke }: { g: SigilGeometry; stroke: string }) {
  return (
    <g data-part="core">
      <g fill="none" stroke={stroke} strokeLinecap="round">
        <path d={g.rays} strokeWidth={g.rayStrokeWidth} />
        <circle cx="50" cy="50" r={g.core.r} strokeWidth={g.core.strokeWidth} />
      </g>
      <circle cx="50" cy="50" r={g.dot} fill={stroke} />
    </g>
  );
}

const GLOW: CSSProperties = {
  background: `radial-gradient(circle closest-side, ${SIGIL_COLORS.violet}73, ${SIGIL_COLORS.cyan}29 45%, transparent)`,
};

export function RuneSigil({ size = 32, animated = false, title, className }: RuneSigilProps) {
  // useId output contains characters that are unsafe inside url(#…).
  const id = `rs${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const variant = variantForSize(size);
  const g = sigilGeometry(variant);
  const stroke = `url(#${id}-stroke)`;
  const a11y = title ? { role: 'img' as const, 'aria-label': title } : { 'aria-hidden': true as const };
  const svgProps = { viewBox: '0 0 100 100', width: size, height: size, focusable: 'false' as const };

  return (
    <span
      {...a11y}
      data-testid="rune-sigil"
      data-variant={variant}
      data-animated={animated ? 'true' : 'false'}
      className={['relative inline-block shrink-0', className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-[-12%] rounded-full ${animated ? 'animate-sigil-pulse motion-reduce:animate-none' : ''}`}
        style={GLOW}
      />
      {animated ? (
        <>
          {/* Ring layer rotates as a whole (compositor transform). */}
          <span aria-hidden="true" className="absolute inset-0 animate-sigil-spin motion-reduce:animate-none">
            <svg {...svgProps} className="block" aria-hidden="true">
              <Gradients id={`${id}r`} />
              <Ring g={g} stroke={`url(#${id}r-stroke)`} />
            </svg>
          </span>
          <svg {...svgProps} className="absolute inset-0 block" aria-hidden="true">
            <Gradients id={id} />
            <Core g={g} stroke={stroke} />
          </svg>
        </>
      ) : (
        <svg {...svgProps} className="absolute inset-0 block" aria-hidden="true">
          <Gradients id={id} />
          <Ring g={g} stroke={stroke} />
          <Core g={g} stroke={stroke} />
        </svg>
      )}
    </span>
  );
}

export default RuneSigil;
