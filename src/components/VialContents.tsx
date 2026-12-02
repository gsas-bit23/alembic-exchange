// Realistic contents of a vial (Req R8), drawn from the shared appearance map
// in src/lib/vialAppearance.ts. Used by the exchange shelf, hero vials,
// exchange preview, flicker tiles and portfolio thumbnails.
//
// Structure (place inside a `relative` vial body with rounded corners):
//   [data-liquid]  the contents, clipped to the vial's bottom corners:
//                  body gradient, static state texture (metal streaks,
//                  powder grains, crystal facets), surface wave and the
//                  in-body effects (shimmer, sheen, swirl, fizz, glints …).
//   [data-above]   above-surface effects that may leave the liquid:
//                  vapour, sparks, falling dust.
//
// Performance rules (R6/R8): CSS keyframes animating transform and opacity
// only, no filters or backdrop blur, static textures painted once. Particle
// layers carry `data-particle="extra"` beyond a base count (hidden on phones
// and low-power devices), all particles hide under reduced motion, and the
// host scene pauses them off screen. Distances use container-query units so
// the same keyframes work from a 14px thumbnail to a 190px hero vial.
// Decorative: everything is aria-hidden; labels sit on their own chips above.
//
// Lazy layers (mobile performance pass): until the vial first comes near the
// viewport (shared IntersectionObserver, useNearViewport), [data-liquid] is
// a single element painted as a static swatch of the same substance (body
// gradient + texture). The animated layers mount when it nears, inside the
// same [data-liquid] node. Tiles always use the one-element swatch.
import { memo, useRef, type CSSProperties, type ReactNode } from 'react';
import { phase, type VialAppearance, type VialEffect } from '@/lib/vialAppearance';
import { useNearViewport } from './motion/useNearViewport';

export type VialContentsSize = 'mini' | 'tile' | 'cell' | 'preview' | 'hero';

/** Base particle counts per effect and size; `extra` adds that many more on capable screens. */
const PARTICLES: Record<VialContentsSize, { base: number; extra: number }> = {
  mini: { base: 0, extra: 0 },
  tile: { base: 0, extra: 0 },
  cell: { base: 1, extra: 1 },
  preview: { base: 1, extra: 1 },
  hero: { base: 3, extra: 2 },
};

/** Effects that are particles (spawned several times, hidden under reduced motion). */
const PARTICLE_EFFECTS = new Set<VialEffect>(['fizz', 'sparks', 'dust', 'vapour', 'glint']);

/** Sizes that animate at all. Tiles are static swatches (39 at once in the band). */
const ANIMATED: Record<VialContentsSize, boolean> = { mini: true, tile: false, cell: true, preview: true, hero: true };

export interface VialContentsProps {
  appearance: VialAppearance;
  /** Atomic number: seeds the animation phase so neighbours never move in step. */
  seed: number;
  size?: VialContentsSize;
  className?: string;
}

const hexA = (hex: string, alpha: number) =>
  `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;

/** Negative delay so each layer starts mid-cycle at a seeded point. */
const delay = (seed: number, salt: number, seconds: number): CSSProperties => ({
  animationDelay: `${(-phase(seed, salt) * seconds).toFixed(2)}s`,
});

function stateTexture(a: VialAppearance): CSSProperties | null {
  switch (a.state) {
    case 'metal':
      return {
        backgroundImage: [
          `linear-gradient(90deg, transparent 18%, ${hexA(a.highlight, 0.4)} 30%, transparent 44%)`,
          `repeating-linear-gradient(90deg, ${hexA(a.deep, 0.14)} 0 1px, transparent 1px 4px)`,
        ].join(', '),
      };
    case 'powder':
      return {
        // Two offset grain grids at co-prime sizes read as random grit.
        backgroundImage: [
          `radial-gradient(circle at 30% 30%, ${hexA(a.highlight, 0.55)} 0 0.5px, transparent 1px)`,
          `radial-gradient(circle at 70% 60%, ${hexA(a.deep, 0.55)} 0 0.6px, transparent 1.1px)`,
          `radial-gradient(circle at 50% 80%, ${hexA(a.deep, 0.35)} 0 0.8px, transparent 1.4px)`,
        ].join(', '),
        backgroundSize: '5px 4px, 7px 6px, 11px 9px',
      };
    case 'crystal':
      return {
        backgroundImage: [
          `linear-gradient(115deg, transparent 30%, ${hexA(a.highlight, 0.7)} 31% 36%, transparent 37%)`,
          `linear-gradient(62deg, transparent 52%, ${hexA(a.highlight, 0.45)} 53% 57%, transparent 58%)`,
          `linear-gradient(160deg, transparent 64%, ${hexA(a.deep, 0.6)} 65% 72%, transparent 73%)`,
        ].join(', '),
      };
    default:
      return null;
  }
}

/** Jagged crystal tops (static clip-path, never animated). */
const CRYSTAL_CLIP = 'polygon(0 22%, 14% 4%, 26% 18%, 40% 0, 55% 16%, 68% 2%, 82% 20%, 100% 6%, 100% 100%, 0 100%)';

function Particles({
  count,
  extra,
  render,
}: {
  count: number;
  extra: number;
  render: (i: number) => { className: string; style: CSSProperties };
}) {
  const out: ReactNode[] = [];
  for (let i = 0; i < count + extra; i++) {
    const { className, style } = render(i);
    out.push(
      <span
        key={i}
        data-fx="particle"
        data-particle={i >= count ? 'extra' : undefined}
        className={`absolute ${className} motion-reduce:hidden`}
        style={style}
      />,
    );
  }
  return <>{out}</>;
}

/**
 * One-element static swatch: texture over the body gradient with a lit top,
 * the same colours the full layers show at rest. Used before mount and for tiles.
 */
export function swatchStyle(a: VialAppearance): CSSProperties {
  const texture = stateTexture(a);
  const body = `linear-gradient(0deg, ${a.deep} 0%, ${a.base} 55%, ${a.base} 82%, ${hexA(a.highlight, 0.9)} 100%)`;
  return {
    backgroundImage: [texture?.backgroundImage, body].filter(Boolean).join(', '),
    backgroundSize: texture?.backgroundSize ? `${texture.backgroundSize}, auto` : undefined,
    clipPath: a.state === 'crystal' ? CRYSTAL_CLIP : undefined,
  };
}

const LIQUID_CLASS = 'pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden rounded-b-[inherit]';

function VialContentsImpl({ appearance: a, seed, size = 'cell', className }: VialContentsProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const near = useNearViewport(ref, ANIMATED[size]);
  const level = `${Math.round(a.level * 100)}%`;
  const liquidClass = [LIQUID_CLASS, className].filter(Boolean).join(' ');

  if (!near) {
    // Static swatch: one element, no animation, no particles.
    return (
      <span
        ref={ref}
        aria-hidden="true"
        data-liquid=""
        data-state={a.state}
        data-effects=""
        data-near="false"
        className={liquidClass}
        style={{ height: level, ...swatchStyle(a) }}
      />
    );
  }

  const animated = ANIMATED[size];
  const { base, extra } = PARTICLES[size];
  const effects = animated ? a.effects : [];
  const has = (e: VialEffect) => effects.includes(e);
  // Particle effects spawn `base` (+ `extra`) copies; zero on thumbnails.
  const pc = (e: VialEffect) => (PARTICLE_EFFECTS.has(e) ? base : 1);
  const extraFor = (e: VialEffect) => (pc(e) > 0 ? extra : 0);
  const fluid = a.state === 'liquid' || has('blob');
  const texture = stateTexture(a);
  // Hover reaction: liquids slosh, everything else shifts and settles.
  const hover = !animated
    ? ''
    : fluid
      ? 'group-hover:animate-fx-slosh motion-reduce:animate-none'
      : 'group-hover:animate-fx-settle motion-reduce:animate-none';

  const body: CSSProperties = {
    // Mostly base colour, shading to deep at the bottom; the highlight is a
    // narrow lit band near the top, plus a soft side reflection of the glass.
    backgroundImage: [
      `linear-gradient(90deg, ${hexA(a.deep, 0.55)} 0%, transparent 28%, transparent 70%, ${hexA(a.deep, 0.45)} 100%)`,
      `linear-gradient(0deg, ${a.deep} 0%, ${a.base} 55%, ${a.base} 82%, ${hexA(a.highlight, 0.9)} 100%)`,
    ].join(', '),
    clipPath: a.state === 'crystal' ? CRYSTAL_CLIP : undefined,
  };

  return (
    <>
      <span
        ref={ref}
        aria-hidden="true"
        data-liquid=""
        data-state={a.state}
        data-effects={effects.join(' ')}
        data-near="true"
        className={`${liquidClass} [container-type:size]`}
        style={{ height: level }}
      >
        {/* Body, with the blob wobble on heavy liquid metals. */}
        <span
          data-part="body"
          className={`absolute inset-x-0 bottom-0 ${fluid ? 'top-[10%]' : 'top-0'} ${
            has('blob') ? 'origin-bottom animate-fx-blob rounded-t-[45%] motion-reduce:animate-none' : ''
          }`}
          style={{ ...body, ...(has('blob') ? delay(seed, 1, 3.2) : null) }}
        >
          {texture && (
            <span
              data-part="texture"
              className={`absolute inset-0 ${has('granules') ? 'animate-fx-granule motion-reduce:animate-none' : ''} ${hover && !fluid ? hover : ''} motion-reduce:animate-none`}
              style={{ ...texture, ...(has('granules') ? delay(seed, 2, 3.4) : null) }}
            />
          )}
        </span>

        {/* Surface: a wide meniscus that sways and sloshes on hover. */}
        {fluid && (
          <span
            data-part="surface"
            className={`absolute -inset-x-1/4 top-0 h-[22%] rounded-[50%] ${animated ? 'animate-fx-wave motion-reduce:animate-none' : ''} ${hover} motion-reduce:animate-none`}
            style={{
              backgroundImage: `linear-gradient(180deg, ${a.highlight}, ${a.base})`,
              ...(animated ? delay(seed, 3, 4.6) : null),
            }}
          />
        )}

        {has('swirl') && (
          <span
            className="absolute -inset-1/2 animate-fx-swirl motion-reduce:animate-none"
            style={{
              backgroundImage: `conic-gradient(from 0deg, transparent, ${hexA(a.highlight, 0.55)} 12%, transparent 26%, ${hexA(a.deep, 0.6)} 40%, transparent 55%, ${hexA(a.highlight, 0.4)} 70%, transparent 85%)`,
              ...delay(seed, 4, 14),
            }}
          />
        )}

        {has('shimmer') && (
          <span
            className="absolute inset-0 animate-fx-shimmer motion-reduce:animate-none"
            style={{
              backgroundImage: `radial-gradient(circle, ${hexA(a.highlight, 0.9)} 0 0.45px, transparent 0.9px), radial-gradient(circle, #ffffffb3 0 0.4px, transparent 0.8px)`,
              backgroundSize: '7px 6px, 11px 13px',
              backgroundPosition: '0 0, 4px 5px',
              ...delay(seed, 5, 2.8),
            }}
          />
        )}

        {has('magnetic') && (
          <span
            className="absolute -inset-x-[10%] inset-y-0 origin-bottom animate-fx-field motion-reduce:animate-none"
            style={{
              backgroundImage: `repeating-radial-gradient(ellipse 60% 90% at 50% 120%, transparent 0 3px, ${hexA(a.highlight, 0.8)} 3px 4px)`,
              ...delay(seed, 6, 3.2),
            }}
          />
        )}

        {has('glow') && (
          <span
            className="absolute inset-[-20%] animate-fx-glow motion-reduce:animate-none"
            style={{
              backgroundImage: `radial-gradient(circle closest-side, ${hexA(a.highlight, 0.9)}, ${hexA(a.highlight, 0.25)} 55%, transparent)`,
              ...delay(seed, 7, 3.6),
            }}
          />
        )}

        {has('iridescent') && (
          <span
            className="absolute inset-y-0 -left-1/4 w-[150%] animate-fx-irid motion-reduce:animate-none"
            style={{
              backgroundImage:
                'linear-gradient(100deg, #f472b680, #60a5fa80 25%, #34d39966 45%, #e879f980 65%, #22d3ee80 85%, #f472b680)',
              ...delay(seed, 8, 9),
            }}
          />
        )}

        {has('sheen') && (
          <span
            data-fx="particle"
            className="absolute inset-y-0 left-0 w-1/3 animate-fx-sheen motion-reduce:hidden"
            style={{
              backgroundImage: 'linear-gradient(90deg, transparent, #ffffffb3, transparent)',
              ...delay(seed, 9, 5.5),
            }}
          />
        )}

        {has('fizz') && (
          <Particles
            count={pc('fizz')}
            extra={extraFor('fizz')}
            render={(i) => ({
              className: 'bottom-[6%] size-[max(2px,9cqw)] animate-fx-fizz rounded-full border motion-reduce:hidden',
              style: {
                left: `${18 + ((phase(seed, 20 + i) * 64) | 0)}%`,
                borderColor: hexA(a.highlight, 0.9),
                backgroundColor: hexA(a.accent, 0.35),
                ['--rise' as string]: '85cqh',
                animationDuration: `${(1.4 + phase(seed, 30 + i) * 1.2).toFixed(2)}s`,
                ...delay(seed, 40 + i, 1.9),
              },
            })}
          />
        )}

        {has('glint') && (
          <Particles
            count={pc('glint')}
            extra={extraFor('glint')}
            render={(i) => ({
              className: 'size-[max(4px,22cqw)] animate-fx-glint motion-reduce:hidden',
              style: {
                left: `${14 + ((phase(seed, 50 + i) * 62) | 0)}%`,
                top: `${22 + ((phase(seed, 60 + i) * 50) | 0)}%`,
                backgroundImage: `linear-gradient(90deg, transparent 44%, #ffffff 50%, transparent 56%), linear-gradient(0deg, transparent 44%, #ffffff 50%, transparent 56%)`,
                ...delay(seed, 70 + i, 3.8),
              },
            })}
          />
        )}
      </span>

      {/* Above the surface: vapour, sparks and falling dust. */}
      {(has('vapour') || has('sparks') || has('dust')) && (
        <span
          aria-hidden="true"
          data-above=""
          className="pointer-events-none absolute inset-x-0 [container-type:size]"
          style={{ bottom: level, height: `${Math.round((1 - a.level) * 70)}%` }}
        >
          {has('vapour') && (
            <Particles
              count={pc('vapour')}
              extra={extraFor('vapour')}
              render={(i) => ({
                className: 'bottom-0 size-[max(6px,40cqw)] animate-fx-vapour rounded-full motion-reduce:hidden',
                style: {
                  left: `${10 + ((phase(seed, 80 + i) * 45) | 0)}%`,
                  backgroundImage: `radial-gradient(circle closest-side, ${hexA(a.highlight, 0.55)}, transparent)`,
                  ['--rise' as string]: '90cqh',
                  ['--drift' as string]: `${i % 2 ? -18 : 18}%`,
                  ...delay(seed, 90 + i, 5.2),
                },
              })}
            />
          )}
          {has('sparks') && (
            <Particles
              count={pc('sparks')}
              extra={extraFor('sparks')}
              render={(i) => ({
                className: 'bottom-0 size-[max(2px,8cqw)] animate-fx-spark rounded-full motion-reduce:hidden',
                style: {
                  left: `${20 + ((phase(seed, 100 + i) * 60) | 0)}%`,
                  backgroundColor: i % 2 ? '#ffffff' : a.accent,
                  boxShadow: `0 0 4px 1px ${hexA(a.accent, 0.8)}`,
                  ['--drift' as string]: `${i % 2 ? -160 : 160}%`,
                  animationDuration: `${(1.3 + phase(seed, 110 + i) * 0.9).toFixed(2)}s`,
                  ...delay(seed, 120 + i, 1.7),
                },
              })}
            />
          )}
          {has('dust') && (
            <Particles
              count={pc('dust')}
              extra={extraFor('dust')}
              render={(i) => ({
                className: 'top-0 size-[max(1.5px,5cqw)] animate-fx-dust rounded-full motion-reduce:hidden',
                style: {
                  left: `${15 + ((phase(seed, 130 + i) * 70) | 0)}%`,
                  backgroundColor: a.highlight,
                  ['--fall' as string]: '100cqh',
                  ...delay(seed, 140 + i, 4.8),
                },
              })}
            />
          )}
        </span>
      )}
    </>
  );
}

/** Memoised: contents depend only on static appearance data, never on price ticks. */
export const VialContents = memo(VialContentsImpl);

export default VialContents;
