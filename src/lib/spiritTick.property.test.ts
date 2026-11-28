// Property-based tests for the spirit tick engine.
// See design.md "Spirit tick engine design"; Requirements 2.3, 2.4, 2.8.

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  createSpiritRng,
  nextMultiplier,
} from './spiritTick';

const multiplierArb = fc.integer({ min: 500, max: 2000 })
  .map((m) => m / 1000); // multipliers in [0.5, 2.0]

describe('spiritTick properties', () => {
  // Property 1: Spirit tick clamp bounds
  // **Validates: Requirements 2.4**
  it('nextMultiplier always returns a multiplier in [0.5, 2.0]', () => {
    const seedArb = fc.integer({ min: 0, max: 2 ** 31 - 1 });
    fc.assert(
      fc.property(seedArb, multiplierArb, (seed, start) => {
        const rng = createSpiritRng(seed);
        const next = nextMultiplier(start, rng);
        expect(next).toBeGreaterThanOrEqual(0.5);
        expect(next).toBeLessThanOrEqual(2.0);
      }),
      { numRuns: 200 }
    );
  });

  // Property 2: Live price determinism
  // **Validates: Requirements 2.8**
  it('the multiplier sequence for a fixed seed is deterministic', () => {
    const seedArb = fc.integer({ min: 0, max: 2 ** 31 - 1 });
    fc.assert(
      fc.property(seedArb, multiplierArb, (seed, start) => {
        const N = 10;
        const runSequence = () => {
          const rng = createSpiritRng(seed);
          const out: number[] = [];
          let m = start;
          for (let i = 0; i < N; i++) {
            m = nextMultiplier(m, rng);
            out.push(m);
          }
          return out;
        };
        const first = runSequence();
        const second = runSequence();
        expect(first).toEqual(second);
      }),
      { numRuns: 200 }
    );
  });
});
