// Performance mechanisms (redesign spec R6): off-screen pausing, pausing the
// page behind modals, low-power detection, and memoised tick-heavy components.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isLowPower, PerfHints } from './PerfHints';
import { usePauseOffscreen } from './usePauseOffscreen';
import { FlickerTiles } from './FlickerTiles';
import { CountUp } from './CountUp';
import { SpectralBackdrop } from './SpectralBackdrop';
import { Vial } from '../Vial';
import { ExchangeClient } from '../ExchangeClient';
import { AccountProvider } from '../providers/AccountProvider';
import { MarketProvider } from '../providers/MarketProvider';

/** IntersectionObserver whose callbacks the test triggers by hand. */
class ManualObserver {
  static instances: ManualObserver[] = [];
  targets: Element[] = [];
  constructor(private readonly cb: IntersectionObserverCallback) {
    ManualObserver.instances.push(this);
  }
  observe(el: Element) {
    this.targets.push(el);
  }
  unobserve() {}
  disconnect() {
    this.targets = [];
  }
  takeRecords() {
    return [];
  }
  fire(isIntersecting: boolean) {
    const entries = this.targets.map((target) => ({ target, isIntersecting }) as IntersectionObserverEntry);
    this.cb(entries, this as unknown as IntersectionObserver);
  }
}

const RealIO = globalThis.IntersectionObserver;
afterEach(() => {
  cleanup();
  globalThis.IntersectionObserver = RealIO;
  ManualObserver.instances = [];
  document.documentElement.removeAttribute('data-lowpower');
  document.documentElement.removeAttribute('data-modal-open');
});

function useManualObserver() {
  globalThis.IntersectionObserver = ManualObserver as unknown as typeof IntersectionObserver;
}

function Scene() {
  const ref = usePauseOffscreen<HTMLDivElement>();
  return <div ref={ref} data-testid="scene" />;
}

describe('usePauseOffscreen', () => {
  it('marks a scene data-offscreen while it is out of view', () => {
    useManualObserver();
    render(<Scene />);
    const scene = screen.getByTestId('scene');
    const io = ManualObserver.instances[0];
    act(() => io.fire(false));
    expect(scene.hasAttribute('data-offscreen')).toBe(true);
    act(() => io.fire(true));
    expect(scene.hasAttribute('data-offscreen')).toBe(false);
  });

  it('uses one observer for a whole spectral backdrop', () => {
    useManualObserver();
    render(<SpectralBackdrop />);
    expect(ManualObserver.instances).toHaveLength(1);
  });
});

describe('FlickerTiles', () => {
  const tiles = [
    { number: 29, symbol: 'Cu', name: 'Copper', color: '#b87333' },
    { number: 79, symbol: 'Au', name: 'Gold', color: '#e0b84a' },
  ];

  it('stays unlit until the band scrolls into view, with one observer for all tiles', () => {
    useManualObserver();
    const { container } = render(<FlickerTiles tiles={tiles} />);
    const band = container.querySelector('[data-tiles]')!;
    expect(ManualObserver.instances).toHaveLength(1);
    expect(band.hasAttribute('data-lit')).toBe(false);
    act(() => ManualObserver.instances[0].fire(true));
    expect(band.hasAttribute('data-lit')).toBe(true);
  });

  it('animates with CSS keyframes and staggered delays, not per-tile JS', () => {
    const { container } = render(<FlickerTiles tiles={tiles} />);
    const items = [...container.querySelectorAll('li')];
    expect(items.every((li) => li.className.includes('animate-tile-in'))).toBe(true);
    expect(items.map((li) => li.style.animationDelay)).toEqual(['0ms', '70ms']);
  });
});

describe('low-power hints', () => {
  it('treats ≤4 cores, ≤4 GB memory or Save-Data as low power', () => {
    expect(isLowPower({ hardwareConcurrency: 4 })).toBe(true);
    expect(isLowPower({ deviceMemory: 2 })).toBe(true);
    expect(isLowPower({ connection: { saveData: true } })).toBe(true);
    expect(isLowPower({ hardwareConcurrency: 8, deviceMemory: 8 })).toBe(false);
    expect(isLowPower({})).toBe(false);
  });

  it('flags <html> after mount only', () => {
    const cores = Object.getOwnPropertyDescriptor(Navigator.prototype, 'hardwareConcurrency');
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2, configurable: true });
    try {
      render(<PerfHints />);
      expect(document.documentElement.hasAttribute('data-lowpower')).toBe(true);
    } finally {
      delete (navigator as { hardwareConcurrency?: number }).hardwareConcurrency;
      if (cores) Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', cores);
    }
  });
});

describe('modal pause', () => {
  beforeEach(() => localStorage.clear());

  it('flags <html> while the element drawer is open so the shelf behind it pauses', () => {
    const { container } = render(
      <MarketProvider seed={1} now={() => 0}>
        <AccountProvider>
          <main>
            <ExchangeClient />
          </main>
        </AccountProvider>
      </MarketProvider>,
    );
    const root = document.documentElement;
    expect(root.hasAttribute('data-modal-open')).toBe(false);
    fireEvent.click(container.querySelector<HTMLElement>('[data-symbol="Cu"]')!);
    expect(root.hasAttribute('data-modal-open')).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(root.hasAttribute('data-modal-open')).toBe(false);
  });
});

describe('memoisation', () => {
  const memoType = Symbol.for('react.memo');
  it.each([
    ['Vial', Vial],
    ['FlickerTiles', FlickerTiles],
    ['CountUp', CountUp],
    ['SpectralBackdrop', SpectralBackdrop],
  ])('%s is a memo component', (_, C) => {
    expect((C as unknown as { $$typeof: symbol }).$$typeof).toBe(memoType);
  });
});
