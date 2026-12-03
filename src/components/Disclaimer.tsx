// Site footer rendered on every page by the root layout: brand, navigation,
// data credits and the persistent paper-trading disclaimer (Req 7.1, R2.8).
// No hooks, so it works as a server component.
import Link from 'next/link';
import { RuneSigil } from './RuneSigil';

export const DISCLAIMER_TEXT =
  'Alembic Exchange is an educational paper-trading simulation. Prices are approximate references only and do not constitute financial advice.';

const LINK =
  'rounded text-muted transition-colors duration-200 hover:text-accent motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent';

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '/exchange', label: 'Exchange' },
      { href: '/portfolio', label: 'Portfolio' },
      { href: '/#how-it-works', label: 'How it works' },
    ],
  },
  {
    title: 'Project',
    links: [
      { href: '/about', label: 'About & credits' },
      { href: '/about#credits', label: 'Data sources' },
    ],
  },
] as const;

export function Disclaimer() {
  return (
    <footer role="contentinfo" className="relative mt-10 border-t border-line bg-surface/60">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent"
      />
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex max-w-sm flex-col gap-3">
          <p className="inline-flex items-center gap-2 font-display text-lg font-semibold text-fg">
            <RuneSigil size={28} />
            Alembic Exchange
          </p>
          <p className="text-sm leading-relaxed text-muted">
            Paper-trade the periodic table. Real reference prices, a simulated market and zero
            real money.
          </p>
          <p className="text-sm text-muted">
            Built by Mateen Abbas,{' '}
            <a
              href="https://x.com/Android_user00"
              target="_blank"
              rel="me noopener noreferrer"
              className={`${LINK} underline`}
            >
              @Android_user00 on X
            </a>
          </p>
          <p className="text-xs text-faint">
            Prices: USGS Mineral Commodity Summaries 2026 (public domain), EIA Uranium Marketing
            Annual Report 2025 (public domain) and World Bank Pink Sheet (CC BY 4.0).
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={`Footer ${col.title.toLowerCase()}`}>
            <p className="mb-3 font-display text-sm font-semibold text-fg">{col.title}</p>
            <ul className="flex flex-col gap-2 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={LINK}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="container-page py-5">
          <p data-testid="disclaimer" className="text-center text-xs leading-relaxed text-muted">
            {DISCLAIMER_TEXT}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Disclaimer;
