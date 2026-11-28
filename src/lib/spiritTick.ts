// Spirit tick engine — pure price random-walk logic (no React, no I/O).
// See design.md "Spirit tick engine design" and Requirements 2.3, 2.4, 2.8.

/**
 * mulberry32 PRNG: deterministic, fast, seeded.
 * Returns floats in [0, 1).
 */
export function createSpiritRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Seed for a session's PRNG: crypto random when available,
 * Date.now() fallback (Error Handling table, "Spirit tick PRNG seed failure").
 */
export function createSeed(): number {
  try {
    if (typeof globalThis.crypto?.getRandomValues === 'function') {
      return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
    }
  } catch {
    // fall through to Date.now()
  }
  return Date.now();
}

/** Clamp a multiplier to [0.5, 2.0] (Req 2.4). */
export function clampMultiplier(m: number): number {
  return Math.min(2.0, Math.max(0.5, m));
}

/**
 * One random-walk step of at most ±5%, then clamped (Req 2.3, 2.4).
 */
export function nextMultiplier(
  currentMultiplier: number,
  rng: () => number
): number {
  const step = (rng() - 0.5) * 0.1; // ∈ [-0.05, +0.05]
  return clampMultiplier(currentMultiplier + step);
}

/** Live price is exactly reference × multiplier, no offsets (Req 2.8). */
export function livePrice(referencePrice: number, multiplier: number): number {
  return referencePrice * multiplier;
}
