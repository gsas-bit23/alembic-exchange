// @vitest-environment node
// Reduced-motion audit (Req 6.6). globals.css zeroes every animation and
// transition under prefers-reduced-motion (checked in app/theme.test.ts); this
// test also requires each animated class string in a component to declare its
// own static `motion-reduce:` equivalent, so nothing relies on the global rule alone.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = fileURLToPath(new URL('.', import.meta.url));

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sources(p);
    return p.endsWith('.tsx') && !p.includes('.test.') ? [p] : [];
  });
}

/** Class-like string literals ('…', "…", `…`) in a source file. */
function classStrings(code: string): string[] {
  return [...code.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]);
}

const STATIC_ANIMATION = /\bmotion-reduce:(animate-none|glow-static|hidden)\b/;
const STATIC_TRANSITION = /\bmotion-reduce:transition-none\b/;

describe('reduced motion (Req 6.6)', () => {
  const files = sources(SRC);

  it('every animate-* class has a motion-reduce static equivalent', () => {
    const offenders: string[] = [];
    let found = 0;
    for (const file of files) {
      for (const s of classStrings(readFileSync(file, 'utf8'))) {
        if (!/(^|\s)animate-(?!none\b)[a-z-]+/.test(s)) continue;
        found++;
        if (!STATIC_ANIMATION.test(s)) offenders.push(`${file.slice(SRC.length)}: ${s.trim()}`);
      }
    }
    expect(found).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });

  it('every transition class is disabled with motion-reduce:transition-none', () => {
    const offenders: string[] = [];
    for (const file of files) {
      for (const s of classStrings(readFileSync(file, 'utf8'))) {
        if (!/(^|\s)transition(-[a-z[\],]+)?(?=\s|$)/.test(s)) continue;
        if (!STATIC_TRANSITION.test(s)) offenders.push(`${file.slice(SRC.length)}: ${s.trim()}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
