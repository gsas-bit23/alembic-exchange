import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import pricesJson from '@/data/prices.json';
import { parsePriceRecords } from './pricesData';

const valid = {
  symbol: 'Au',
  name: 'Gold',
  priceUsdPerKg: 85500,
  source: 'World Bank Pink Sheet',
  asOf: '2026-01-06',
  vialColor: '#ffd700',
  kind: 'element',
};

describe('parsePriceRecords', () => {
  it('accepts the bundled prices.json', () => {
    const r = parsePriceRecords(pricesJson);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.records).toHaveLength(pricesJson.length);
  });

  it.each([
    ['not an array', { foo: 1 }],
    ['null', null],
    ['empty list', []],
    ['missing symbol', [{ ...valid, symbol: '' }]],
    ['non-numeric price', [{ ...valid, priceUsdPerKg: '12' }]],
    ['zero price', [{ ...valid, priceUsdPerKg: 0 }]],
    ['NaN price', [{ ...valid, priceUsdPerKg: NaN }]],
    ['abbreviated source name', [{ ...valid, source: 'USGS MCS 2026' }]],
    ['bad kind', [{ ...valid, kind: 'gas' }]],
    ['duplicate symbol', [valid, valid]],
  ])('rejects %s', (_label, raw) => {
    const r = parsePriceRecords(raw);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).not.toBe('');
  });

  it('never throws on arbitrary input', () => {
    fc.assert(
      fc.property(fc.anything(), (raw) => {
        const r = parsePriceRecords(raw);
        expect(typeof r.ok).toBe('boolean');
      })
    );
  });
});
