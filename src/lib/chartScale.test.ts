import { describe, expect, it } from 'vitest';
import { DEFAULT_CHART_BOX, formatElapsed, scaleHistory, toPolylinePoints } from './chartScale';

const box = DEFAULT_CHART_BOX;
const left = box.padLeft;
const right = box.width - box.padRight;
const top = box.padTop;
const bottom = box.height - box.padBottom;
const midY = (top + bottom) / 2;

describe('scaleHistory', () => {
  it('returns no points for empty history', () => {
    const s = scaleHistory([]);
    expect(s.points).toEqual([]);
    expect(s.spanMs).toBe(0);
  });

  it('maps min price to bottom, max to top, first/last time to left/right', () => {
    const s = scaleHistory([
      { t: 1000, price: 10 },
      { t: 2000, price: 20 },
      { t: 3000, price: 15 },
    ]);
    expect(s.minPrice).toBe(10);
    expect(s.maxPrice).toBe(20);
    expect(s.spanMs).toBe(2000);
    expect(s.points[0]).toEqual({ x: left, y: bottom });
    expect(s.points[1]).toEqual({ x: (left + right) / 2, y: top });
    expect(s.points[2]).toEqual({ x: right, y: midY });
  });

  it('centres a single point without NaN', () => {
    const s = scaleHistory([{ t: 5, price: 42 }]);
    expect(s.points).toEqual([{ x: (left + right) / 2, y: midY }]);
  });

  it('draws a flat series along the vertical middle', () => {
    const s = scaleHistory([
      { t: 0, price: 7 },
      { t: 1000, price: 7 },
      { t: 2000, price: 7 },
    ]);
    expect(s.points.every((p) => p.y === midY)).toBe(true);
    expect(s.points.map((p) => p.x)).toEqual([left, (left + right) / 2, right]);
  });

  it('falls back to index spacing when all timestamps are equal', () => {
    const s = scaleHistory([
      { t: 0, price: 1 },
      { t: 0, price: 2 },
    ]);
    expect(s.points.map((p) => p.x)).toEqual([left, right]);
  });

  it('drops non-finite points', () => {
    const s = scaleHistory([
      { t: 0, price: 1 },
      { t: 1000, price: Number.NaN },
      { t: 2000, price: 3 },
    ]);
    expect(s.points).toHaveLength(2);
    expect(toPolylinePoints(s.points)).not.toMatch(/NaN|Infinity/);
  });
});

describe('toPolylinePoints', () => {
  it('joins points as "x,y x,y"', () => {
    expect(toPolylinePoints([{ x: 1, y: 2 }, { x: 3.5, y: 4 }])).toBe('1,2 3.5,4');
  });
});

describe('formatElapsed', () => {
  it('formats as m:ss', () => {
    expect(formatElapsed(0)).toBe('0:00');
    expect(formatElapsed(125_000)).toBe('2:05');
    expect(formatElapsed(-5)).toBe('0:00');
    expect(formatElapsed(Number.NaN)).toBe('0:00');
  });
});
