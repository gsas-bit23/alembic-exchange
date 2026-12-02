import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useRef, useState } from 'react';
import { ElementDrawer, tradeAnnouncement } from './ElementDrawer';
import { AccountProvider } from './providers/AccountProvider';
import { MarketProvider } from './providers/MarketProvider';
import { contrastRatio, readableColor } from '@/lib/contrast';

beforeEach(() => localStorage.clear());

function Harness({ symbol = 'Cu', useReturnRef = false }: { symbol?: string; useReturnRef?: boolean }) {
  const [open, setOpen] = useState(false);
  const returnRef = useRef<HTMLButtonElement>(null);
  return (
    <MarketProvider seed={1} now={() => 0}>
      <AccountProvider>
        <button type="button" onClick={() => setOpen(true)}>
          open
        </button>
        <button type="button" ref={returnRef}>
          other
        </button>
        <ElementDrawer
          symbol={symbol}
          open={open}
          onClose={() => setOpen(false)}
          returnFocusRef={useReturnRef ? returnRef : undefined}
        />
      </AccountProvider>
    </MarketProvider>
  );
}

const dialog = () => screen.getByTestId('element-drawer');
const openDrawer = () => {
  const trigger = screen.getByRole('button', { name: 'open' });
  trigger.focus();
  fireEvent.click(trigger);
  return trigger;
};
const tab = (shiftKey = false) => fireEvent.keyDown(document, { key: 'Tab', shiftKey });

describe('ElementDrawer', () => {
  it('is a modal dialog labelled by its heading with element details (Req 5.1, 6.8)', () => {
    render(<Harness />);
    openDrawer();
    const d = screen.getByRole('dialog');
    expect(d.getAttribute('aria-modal')).toBe('true');
    const heading = document.getElementById(d.getAttribute('aria-labelledby')!);
    expect(heading?.textContent).toContain('Copper');
    expect(screen.getByTestId('drawer-number').textContent).toBe('29');
    expect(screen.getByTestId('drawer-group-period').textContent).toContain('Group 11');
    expect(screen.getByTestId('drawer-reference-source').textContent).toMatch(/World Bank Pink Sheet.*as of 2026-/);
    expect(screen.getByTestId('drawer-live-price').textContent).toMatch(/^◈ .* \/ kg$/);
    expect(screen.getByTestId('simulated-market-label')).toBeTruthy();
  });

  it('moves focus inside on open and Escape closes it, returning focus to the trigger (Req 5.4, 5.5)', () => {
    render(<Harness />);
    const trigger = openDrawer();
    expect(dialog().contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(dialog().getAttribute('data-open')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('returns focus to returnFocusRef when provided', () => {
    render(<Harness useReturnRef />);
    openDrawer();
    fireEvent.click(screen.getByRole('button', { name: /close copper details/i }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'other' }));
  });

  it('traps Tab / Shift+Tab within the drawer (Req 5.4)', () => {
    render(<Harness />);
    openDrawer();
    const focusables = Array.from(
      dialog().querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])'),
    );
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    expect(document.activeElement).toBe(first);
    tab(true);
    expect(document.activeElement).toBe(last);
    tab();
    expect(document.activeElement).toBe(first);
    // Focus escaping the drawer is pulled back in.
    screen.getByRole('button', { name: 'other' }).focus();
    expect(dialog().contains(document.activeElement)).toBe(true);
  });

  it('closes on backdrop click', () => {
    render(<Harness />);
    openDrawer();
    fireEvent.click(screen.getByTestId('drawer-backdrop'));
    expect(dialog().getAttribute('data-open')).toBe('false');
  });

  it('slides with a 250ms transition that is suppressed under reduced motion (Req 5.6, 5.7)', () => {
    render(<Harness />);
    const cls = dialog().className;
    expect(cls).toContain('duration-[250ms]');
    expect(cls).toContain('motion-reduce:transition-none');
    expect(cls).toContain('translate-x-full');
    openDrawer();
    expect(dialog().className).toContain('translate-x-0');
  });

  it('announces a completed trade in a persistent aria-live region (Req 6.9)', () => {
    render(<Harness />);
    const announcer = screen.getByTestId('trade-announcer');
    expect(announcer.getAttribute('aria-live')).toBe('polite');
    openDrawer();
    fireEvent.change(screen.getByLabelText('Quantity (kg)'), { target: { value: '2' } });
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /confirm/i }));
    });
    expect(announcer.textContent).toMatch(/^Bought 2\.00 kg of Copper for ◈ [\d,]+\.\d{2}$/);
    fireEvent.keyDown(document, { key: 'Escape' });
    // Region remains mounted after close.
    expect(screen.getByTestId('trade-announcer').textContent).toContain('Bought');
  });
});

describe('tradeAnnouncement', () => {
  it('formats buys and sells', () => {
    const base = { symbol: 'Cu', qtyKg: 2, pricePerKg: 9.2, fee: 0.092 };
    expect(tradeAnnouncement({ ...base, side: 'buy', total: 18.492 }, 'Copper')).toBe(
      'Bought 2.00 kg of Copper for ◈ 18.49',
    );
    expect(tradeAnnouncement({ ...base, side: 'sell', total: 18.308 }, 'Copper')).toBe(
      'Sold 2.00 kg of Copper for ◈ 18.31',
    );
  });
});

describe('readableColor', () => {
  it('keeps light colours and falls back for dark ones against #1a1008', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(readableColor('#f5c26b', 'fb')).toBe('#f5c26b');
    expect(readableColor('#2a1a10', 'fb')).toBe('fb');
    expect(readableColor('not-a-colour', 'fb')).toBe('fb');
  });
});
