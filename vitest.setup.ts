// jsdom has no IntersectionObserver. motion/react's whileInView / useInView
// need one, so stub it to report every observed element as on screen at once:
// scroll reveals settle in their final state, as they do for a reader who
// scrolls the page.
if (typeof globalThis.IntersectionObserver === 'undefined') {
  class ImmediateIntersectionObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '0px';
    readonly scrollMargin = '0px';
    readonly thresholds = [0];
    constructor(private readonly callback: IntersectionObserverCallback) {}
    observe(target: Element): void {
      const rect = target.getBoundingClientRect();
      const entry = {
        target,
        isIntersecting: true,
        intersectionRatio: 1,
        boundingClientRect: rect,
        intersectionRect: rect,
        rootBounds: null,
        time: 0,
      } as IntersectionObserverEntry;
      queueMicrotask(() => this.callback([entry], this));
    }
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }
  globalThis.IntersectionObserver = ImmediateIntersectionObserver;
}
