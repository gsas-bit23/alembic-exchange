'use client';

// Site header: title, navigation (incl. About link, Req 7.5), persistent purse
// balance formatted "◈ X,XXX.XX" (Req 3.2) and a slot for the sound toggle.

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useAccount } from './providers/AccountProvider';
import { formatPurse } from '@/lib/format';

export interface HeaderProps {
  /** Slot for the SoundToggle control (task 11.1). */
  soundToggle?: ReactNode;
}

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/about', label: 'About' },
] as const;

export function Header({ soundToggle }: HeaderProps) {
  const { purse } = useAccount();

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-soot bg-crypt px-4 py-3">
      <Link
        href="/"
        className="font-display text-xl font-bold tracking-wide text-candle focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle"
      >
        Alembic Exchange
      </Link>

      <nav aria-label="Main">
        <ul className="flex gap-4 font-display text-sm">
          {NAV_LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className="text-parchment underline-offset-4 hover:text-candle hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex items-center gap-3">
        <p className="font-display text-candle">
          <span className="sr-only">Purse balance: </span>
          <span data-testid="purse-balance">{formatPurse(purse)}</span>
        </p>
        {soundToggle ? <div data-testid="sound-toggle-slot">{soundToggle}</div> : null}
      </div>
    </header>
  );
}

export default Header;
