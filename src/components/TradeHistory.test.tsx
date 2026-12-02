import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TradeHistoryView } from './TradeHistory';
import type { TradeRecord } from '@/lib/types';
import { formatTimestamp } from '@/lib/format';

const NAMES: Record<string, string> = { Au: 'Gold', Cu: 'Copper', Ag: 'Silver' };
const nameOf = (s: string) => NAMES[s];

const records: TradeRecord[] = [
  { id: 'a', timestamp: Date.UTC(2026, 0, 1, 10), symbol: 'Cu', action: 'buy', qtyKg: 2, pricePerKg: 100, fee: 1, netCrowns: -201 },
  { id: 'b', timestamp: Date.UTC(2026, 0, 3, 10), symbol: 'Au', action: 'sell', qtyKg: 0.5, pricePerKg: 85_500, fee: 213.75, netCrowns: 42_536.25, realisedPnl: 10 },
  { id: 'c', timestamp: Date.UTC(2026, 0, 2, 10), symbol: 'Ag', action: 'buy', qtyKg: 1, pricePerKg: 1050, fee: 5.25, netCrowns: -1055.25 },
];

const rows = () => screen.queryAllByTestId('trade-row');
const filter = (v: string) =>
  fireEvent.change(screen.getByLabelText('Filter by element'), { target: { value: v } });

describe('TradeHistoryView', () => {
  it('lists trades newest first with all required columns (Req 4.4)', () => {
    render(<TradeHistoryView records={records} nameOf={nameOf} />);
    const table = screen.getByRole('table');
    expect(table.querySelector('caption')?.textContent).toMatch(/most recent first/i);
    const headers = within(table).getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(['Time', 'Element', 'Action', 'Quantity', 'Price / kg', 'Fee', 'Net crowns']);
    headers.forEach((_, i) =>
      expect(within(table).getAllByRole('columnheader')[i].getAttribute('scope')).toBe('col'),
    );

    expect(rows().map((r) => r.textContent?.includes('Gold'))).toEqual([true, false, false]);
    expect(rows()[1].textContent).toContain('Silver');
    expect(rows()[2].textContent).toContain('Copper');

    const cells = within(rows()[0]).getAllByRole('cell').map((c) => c.textContent);
    expect(cells).toEqual([
      formatTimestamp(records[1].timestamp),
      'Sell',
      '0.50 kg',
      '◈ 85,500.00',
      '◈ 213.75',
      '+◈ 42,536.25',
    ]);
    expect(rows()[0].querySelector('time')?.getAttribute('dateTime')).toBe('2026-01-03T10:00:00.000Z');
    expect(within(rows()[2]).getAllByRole('cell')[5].textContent).toBe('−◈ 201.00');
  });

  it('filters by element name or symbol, case-insensitively (Req 4.5)', () => {
    render(<TradeHistoryView records={records} nameOf={nameOf} />);
    filter('COPP');
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain('Copper');
    filter('ag');
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain('Silver');
    expect(screen.getByTestId('trade-history-count').textContent).toBe('1 of 3 trades shown');
    filter('');
    expect(rows()).toHaveLength(3);
  });

  it('shows a no-matches state when the filter excludes everything', () => {
    render(<TradeHistoryView records={records} nameOf={nameOf} />);
    filter('unobtainium');
    expect(rows()).toHaveLength(0);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByTestId('trade-history-no-matches').textContent).toContain('unobtainium');
  });

  it('shows an empty state when there are no trades', () => {
    render(<TradeHistoryView records={[]} nameOf={nameOf} />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByTestId('trade-history-empty').textContent).toMatch(/no trades yet/i);
  });
});
