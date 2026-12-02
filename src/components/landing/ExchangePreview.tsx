'use client';
// Showcase of the exchange UI (Req R2.5): a browser-framed, live miniature of
// the shelf and drawer, fed by the real MarketProvider so prices tick here
// too. The frame tilts gently into place as it scrolls into view. Below it,
// every tradable element's tile flickers in.
//
// Performance (R6): the section itself never reads the market. Only the
// price labels and the focus panel's live block subscribe, so a tick
// re-renders a few leaves instead of the frame and the 39-tile band. Vial
// glows animate opacity only, and the scene pauses while off screen.
import { memo, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useMarket } from '../providers/MarketProvider';
import { PriceChart } from '../PriceChart';
import { SimulatedMarketLabel } from '../SimulatedMarketLabel';
import { FlickerTiles } from '../motion/FlickerTiles';
import { MotionLink } from '../motion/MotionLink';
import { Reveal } from '../motion/Reveal';
import { usePauseOffscreen } from '../motion/usePauseOffscreen';
import { VialContents } from '../VialContents';
import { VIAL_APPEARANCES } from '@/lib/vialAppearance';
import { formatLivePrice } from '@/lib/format';
import { readableColor } from '@/lib/contrast';
import elementsData from '@/data/elements.json';
import pricesData from '@/data/prices.json';
import type { ElementInfo, PriceRecord } from '@/lib/types';
import { PREVIEW_FOCUS, PREVIEW_SYMBOLS, TILE_BAND } from './landingData';

const ELEMENTS = elementsData as unknown as ElementInfo[];
const PRICES = pricesData as PriceRecord[];
const PREVIEW_ELEMENTS = PREVIEW_SYMBOLS.map((s) => ELEMENTS.find((e) => e.symbol === s)).filter(
  (e): e is ElementInfo => e !== undefined,
);
const FOCUS = ELEMENTS.find((e) => e.symbol === PREVIEW_FOCUS);
const FOCUS_REF = PRICES.find((p) => p.symbol === PREVIEW_FOCUS);
const FOCUS_CHART_COLOR = FOCUS_REF ? readableColor(FOCUS_REF.vialColor, 'var(--color-accent)') : undefined;

/** Live price text for one symbol: the only part of a preview vial that ticks. */
function LivePrice({ symbol }: { symbol: string }) {
  const { livePrice } = useMarket();
  const price = livePrice(symbol);
  return <>{price === undefined ? '—' : formatLivePrice(price)}</>;
}

/** Live price and chart of the focused element. */
function FocusLive() {
  const { livePrice, priceHistory } = useMarket();
  const live = livePrice(PREVIEW_FOCUS);
  return (
    <>
      <p className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-faint">Live price</span>
        <span className="font-mono text-lg font-semibold text-accent">
          {live === undefined ? '—' : formatLivePrice(live)}
        </span>
      </p>
      {FOCUS_REF && (
        <p className="flex items-baseline justify-between gap-2 text-xs">
          <span className="text-faint">Reference ({FOCUS_REF.source})</span>
          <span className="font-mono text-muted">{formatLivePrice(FOCUS_REF.priceUsdPerKg)}</span>
        </p>
      )}
      {FOCUS && (
        <PriceChart
          history={priceHistory[PREVIEW_FOCUS] ?? []}
          symbol={PREVIEW_FOCUS}
          name={FOCUS.name}
          vialColor={FOCUS_CHART_COLOR}
        />
      )}
    </>
  );
}

const PreviewShelf = memo(function PreviewShelf() {
  return (
    <ul aria-label="Sample of tradable vials" className="grid grid-cols-4 gap-2 sm:grid-cols-6">
      {PREVIEW_ELEMENTS.map((el) => {
        const active = el.symbol === PREVIEW_FOCUS;
        return (
          <li
            key={el.symbol}
            className={`vial-glow group relative flex aspect-[3/4] flex-col items-center justify-between rounded-t-md rounded-b-xl border p-1 motion-reduce:glow-static ${
              active ? 'border-accent' : 'border-line-strong'
            } bg-glass`}
            style={{ ['--vial-glow' as string]: `${el.vialColor}88` }}
          >
            <VialContents appearance={VIAL_APPEARANCES[el.symbol]} seed={el.number} size="preview" className="rounded-b-xl" />
            <span aria-hidden="true" className="relative self-start rounded bg-ink/80 px-0.5 font-mono text-[0.55rem] text-muted">
              {el.number}
            </span>
            <span className="relative rounded bg-ink/70 px-1 font-display text-sm font-semibold text-fg">
              <span className="sr-only">{el.name} </span>
              <span aria-hidden="true">{el.symbol}</span>
            </span>
            <span className="relative max-w-full truncate rounded bg-ink/80 px-0.5 font-mono text-[0.5rem] text-accent">
              <LivePrice symbol={el.symbol} />
            </span>
          </li>
        );
      })}
    </ul>
  );
});

export function ExchangePreview() {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const sceneRef = usePauseOffscreen<HTMLElement>();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : 14, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [reduce ? 1 : 0.94, 1]);

  return (
    <section ref={sceneRef} aria-labelledby="preview-heading" className="lazy-section relative py-24 sm:py-32">
      <div className="container-page">
        <Reveal className="mx-auto mb-12 flex max-w-2xl flex-col items-center gap-3 text-center">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-gain">Inside the lab</p>
          <h2 id="preview-heading" className="font-display text-3xl font-semibold text-fg sm:text-4xl">
            A shelf that never sleeps
          </h2>
          <p className="text-muted">
            This preview is live: the same spirit ticks that drive the exchange are moving these prices right now.
          </p>
        </Reveal>

        <div ref={ref} style={{ perspective: 1400 }}>
          <motion.figure
            style={{ rotateX, scale, transformOrigin: 'center top' }}
            className="border-gradient mx-auto max-w-5xl overflow-hidden rounded-3xl shadow-[0_40px_120px_-40px_rgb(192_132_252/0.5)] will-change-transform"
          >
            <div className="flex items-center gap-2 border-b border-line bg-elevated/80 px-4 py-3" aria-hidden="true">
              <span className="size-2.5 rounded-full bg-loss/70" />
              <span className="size-2.5 rounded-full bg-spirit/70" />
              <span className="size-2.5 rounded-full bg-gain/70" />
              <span className="ml-3 rounded-md bg-ink/70 px-3 py-0.5 font-mono text-xs text-faint">alembic.exchange/exchange</span>
            </div>
            <div className="grid gap-4 bg-surface p-4 sm:p-6 md:grid-cols-[1.4fr_1fr]">
              <div className="flex flex-col gap-3">
                <SimulatedMarketLabel />
                <PreviewShelf />
              </div>
              {FOCUS && FOCUS_REF && (
                <div className="flex flex-col gap-3 rounded-2xl border border-line bg-elevated/70 p-4">
                  <p className="font-display text-xl font-semibold text-fg">
                    {FOCUS.name} <span className="font-mono text-base text-accent">({FOCUS.symbol})</span>
                  </p>
                  <FocusLive />
                  <MotionLink href="/exchange" size="md" className="w-full">
                    Trade {FOCUS.name} in the exchange
                    <ArrowRight aria-hidden="true" size={16} />
                  </MotionLink>
                </div>
              )}
            </div>
            <figcaption className="sr-only">
              Live preview of the Alembic Exchange shelf and element drawer.
            </figcaption>
          </motion.figure>
        </div>

        <div className="mt-16 flex flex-col items-center gap-5">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-faint">
            Every vial you can trade
          </p>
          <FlickerTiles tiles={TILE_BAND} size="sm" className="max-w-4xl" appearances={VIAL_APPEARANCES} />
        </div>
      </div>
    </section>
  );
}

export default ExchangePreview;
