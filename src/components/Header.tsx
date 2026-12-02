'use client';
// Sticky glass site header (Req 3.2, 7.5, R3.6): brand, main navigation with an
// animated active pill, persistent purse balance "◈ X,XXX.XX" and a slot for
// the sound toggle. Once the page scrolls past 12px the header condenses and
// gains a stronger glass background, border and shadow.
// Performance (R6): condensing is a transform (the bar slides up 6px and its
// content back down 3px) and the stronger glass is a layer whose opacity
// fades in, so scrolling never animates layout or paint-heavy properties.
// The backdrop blur is capped at 8px (glass-blur).
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { FlaskConical } from 'lucide-react';
import { useAccount } from './providers/AccountProvider';
import { formatPurse } from '@/lib/format';

export interface HeaderProps {
  /** Slot for the SoundToggle control. */
  soundToggle?: ReactNode;
}

export const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/exchange', label: 'Exchange' },
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/about', label: 'About' },
] as const;

export const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent';

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  const path = pathname.replace(/\/$/, '') || '/';
  return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
}

export function Header({ soundToggle }: HeaderProps) {
  const { purse } = useAccount();
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => {
    const next = y > 12;
    if (next !== scrolled) setScrolled(next);
  });

  return (
    <header
      data-scrolled={scrolled ? 'true' : 'false'}
      className={[
        'glass-blur sticky top-0 z-30 bg-ink/40 transition-transform duration-300 ease-out motion-reduce:transition-none',
        scrolled ? '-translate-y-1.5' : 'translate-y-0',
      ].join(' ')}
    >
      <div
        aria-hidden="true"
        className={[
          'pointer-events-none absolute inset-0 border-b border-line bg-ink/80 shadow-[0_10px_40px_-20px_rgb(0_0_0/0.9)] transition-opacity duration-300 motion-reduce:transition-none',
          scrolled ? 'opacity-100' : 'opacity-0',
        ].join(' ')}
      />
      <div
        className={[
          'container-page relative flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5 transition-transform duration-300 ease-out motion-reduce:transition-none',
          scrolled ? 'translate-y-0.75' : 'translate-y-0',
        ].join(' ')}
      >
        <Link
          href="/"
          className={`group inline-flex items-center gap-2.5 rounded-lg font-display text-lg font-semibold tracking-tight text-fg ${FOCUS_RING}`}
        >
          <span
            aria-hidden="true"
            className="relative grid size-8 place-items-center rounded-lg border border-line-strong bg-surface text-accent shadow-[0_0_20px_-4px_rgb(34_211_238/0.6)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105 motion-reduce:transition-none"
          >
            <FlaskConical size={17} strokeWidth={1.9} />
          </span>
          Alembic Exchange
        </Link>

        <nav aria-label="Main" className="order-3 w-full sm:order-none sm:w-auto">
          <ul className="flex items-center gap-1 overflow-x-auto rounded-full border border-line bg-surface/70 p-1 text-sm">
            {NAV_LINKS.map(({ href, label }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href} className="relative">
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-raised ring-1 ring-line-strong"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <Link
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={[
                      'relative block rounded-full px-3.5 py-1.5 font-medium whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none',
                      active ? 'text-fg' : 'text-muted hover:text-fg',
                      FOCUS_RING,
                    ].join(' ')}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <p className="rounded-full border border-line bg-surface/70 px-3 py-1.5 font-mono text-sm text-accent">
            <span className="sr-only">Purse balance: </span>
            <span data-testid="purse-balance">{formatPurse(purse)}</span>
          </p>
          {soundToggle ? <div data-testid="sound-toggle-slot">{soundToggle}</div> : null}
        </div>
      </div>
    </header>
  );
}

export default Header;
