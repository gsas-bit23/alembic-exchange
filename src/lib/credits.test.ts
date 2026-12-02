// @vitest-environment node
// The README "Accessibility" contrast table (moved from the About page) must
// match the palette in globals.css and the ratios computed by contrastMatrix.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TEXT_PALETTE, contrastMatrix } from './credits';

const root = path.resolve(__dirname, '../..');
const css = readFileSync(path.join(root, 'src/app/globals.css'), 'utf8');
const readme = readFileSync(path.join(root, 'README.md'), 'utf8');

describe('colour contrast table', () => {
  it('TEXT_PALETTE mirrors the colour tokens in globals.css', () => {
    for (const { token, hex } of TEXT_PALETTE) {
      expect(css).toMatch(new RegExp(`--color-${token}:\\s*${hex};`, 'i'));
    }
  });

  it('every text colour meets AA on every background', () => {
    for (const row of contrastMatrix()) expect(row.minRatio).toBeGreaterThanOrEqual(4.5);
  });

  it('README.md lists every text colour with its current ratios', () => {
    const section = readme.slice(readme.indexOf('## Accessibility'));
    expect(section.startsWith('## Accessibility')).toBe(true);
    for (const row of contrastMatrix()) {
      const line = `| ${row.token} \`${row.hex}\` | ${row.role} | ${row.ratio.toFixed(2)}:1 | ${row.minRatio.toFixed(2)}:1 AA |`;
      expect(section).toContain(line);
    }
  });
});
