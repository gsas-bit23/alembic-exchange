// Mobile performance pass: LCP-safe first paint and metadata.
// The static HTML must show page text fully visible (no inline opacity:0 on
// the hero / page intro / first sections), so the LCP element can paint
// before JavaScript hydrates. Decorative pieces may still animate in.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { act, cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Home from './page';
import AboutPage from './about/page';
import ExchangePage from './exchange/page';
import PortfolioPage from './portfolio/page';
import NotFound from './not-found';
import Template from './template';
import { metadata } from './layout';
import { AccountProvider } from '@/components/providers/AccountProvider';
import { MarketProvider } from '@/components/providers/MarketProvider';
import { resetPageTransitionForTests } from '@/components/motion/PageTransition';
import { Reveal } from '@/components/motion/Reveal';

function ssr(node: ReactNode): HTMLElement {
  const html = renderToString(
    <MarketProvider seed={1} now={() => 0}>
      <AccountProvider>
        <Template>{node}</Template>
      </AccountProvider>
    </MarketProvider>,
  );
  const host = document.createElement('div');
  host.innerHTML = html;
  return host;
}

/** True if the element or an ancestor inside `root` is inline-hidden. */
function hiddenByOpacity(el: Element, root: Element): boolean {
  for (let n: Element | null = el; n && n !== root; n = n.parentElement) {
    if (/opacity:\s*0(?![.\d])/.test(n.getAttribute('style') ?? '')) return true;
  }
  return false;
}

beforeEach(() => {
  localStorage.clear();
  resetPageTransitionForTests();
});
afterEach(cleanup);

describe('LCP text is visible in the static HTML', () => {
  it.each([
    ['landing', <Home key="h" />, 'p.max-w-xl'],
    ['exchange', <ExchangePage key="e" />, 'header p.max-w-2xl'],
    ['portfolio', <PortfolioPage key="p" />, 'header p.max-w-2xl'],
    ['about', <AboutPage key="a" />, 'header p.max-w-2xl'],
    ['404', <NotFound key="n" />, 'header p.max-w-2xl'],
  ] as const)('%s: h1 and intro text are not held at opacity 0', (_, page, leadSel) => {
    const root = ssr(page);
    const h1 = root.querySelector('h1')!;
    const lead = root.querySelector(`main ${leadSel}`)!;
    expect(h1).not.toBeNull();
    expect(lead?.textContent?.length).toBeGreaterThan(30);
    expect(hiddenByOpacity(h1, root)).toBe(false);
    expect(hiddenByOpacity(lead, root)).toBe(false);
  });

  it('landing hero CTAs are visible immediately', () => {
    const root = ssr(<Home />);
    for (const a of root.querySelectorAll('#hero-heading ~ div a')) {
      expect(hiddenByOpacity(a, root)).toBe(false);
    }
  });

  it('scroll reveals are visible in the static HTML (about page cards)', () => {
    const root = ssr(<AboutPage />);
    const cards = root.querySelectorAll('main section[data-reveal]');
    expect(cards.length).toBeGreaterThanOrEqual(2);
    for (const c of cards) {
      expect(c.getAttribute('data-reveal')).toBe('static');
      expect(hiddenByOpacity(c, root)).toBe(false);
    }
  });

  it('decorative elements still animate in (hero vial cluster, eyebrow)', () => {
    const root = ssr(<Home />);
    const eyebrow = root.querySelector('#hero-heading')!.previousElementSibling!;
    expect(eyebrow.getAttribute('style')).toMatch(/opacity:\s*0/);
  });
});

describe('page transitions', () => {
  it('first route of a visit renders static; later client navigations animate', async () => {
    const first = render(<Template>first</Template>);
    expect(screen.getByTestId('page-transition').getAttribute('data-enter')).toBe('static');
    await act(async () => {});
    first.unmount();
    render(<Template>second</Template>);
    expect(screen.getByTestId('page-transition').getAttribute('data-enter')).toBe('animate');
  });
});

describe('Reveal below the fold', () => {
  /** Observer driven by the test: fire(top, intersecting). */
  class ManualIO {
    static last: ManualIO;
    el!: Element;
    constructor(private cb: IntersectionObserverCallback) {
      ManualIO.last = this;
    }
    observe(el: Element) {
      this.el = el;
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
    fire(top: number, isIntersecting: boolean) {
      const rect = { top, bottom: top + 100 } as DOMRect;
      this.cb(
        [{ target: this.el, isIntersecting, boundingClientRect: rect, rootBounds: { height: 800 } as DOMRect } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      );
    }
  }
  const RealIO = globalThis.IntersectionObserver;
  afterEach(() => {
    globalThis.IntersectionObserver = RealIO;
  });

  it('hides content that starts below the viewport, then reveals it on scroll-in', async () => {
    globalThis.IntersectionObserver = ManualIO as unknown as typeof IntersectionObserver;
    render(<Reveal>below</Reveal>);
    const el = screen.getByText('below');
    expect(el.getAttribute('data-reveal')).toBe('static');
    await act(async () => ManualIO.last.fire(5000, false));
    expect(el.getAttribute('data-reveal')).toBe('armed');
    await act(async () => ManualIO.last.fire(600, true));
    expect(el.getAttribute('data-reveal')).toBe('shown');
  });

  it('content on screen at load is never hidden', async () => {
    globalThis.IntersectionObserver = ManualIO as unknown as typeof IntersectionObserver;
    render(<Reveal>above</Reveal>);
    await act(async () => ManualIO.last.fire(100, true));
    expect(screen.getByText('above').getAttribute('data-reveal')).toBe('static');
  });

  it('does not read layout during hydration', () => {
    const src = readFileSync(path.join(process.cwd(), 'src/components/motion/Reveal.tsx'), 'utf8');
    expect(src).not.toMatch(/getBoundingClientRect\(/);
  });
});

describe('metadata', () => {
  it('sets metadataBase to the production URL', () => {
    expect(metadata.metadataBase?.toString()).toBe('https://alembic-exchange.vercel.app/');
  });
});
