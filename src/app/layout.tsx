import type { Metadata, Viewport } from 'next';
// Self-hosted fonts (Req R1.4): bundled at build time, no runtime font requests.
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter-tight/latin-500.css';
import '@fontsource/inter-tight/latin-600.css';
import '@fontsource/inter-tight/latin-700.css';
import '@fontsource/geist-mono/latin-400.css';
import '@fontsource/geist-mono/latin-500.css';
import './globals.css';
import { Providers } from '@/components/providers/Providers';
import { Header } from '@/components/Header';
import { SoundToggle } from '@/components/SoundToggle';
import { StorageWarningBanner } from '@/components/StorageWarningBanner';
import { MarketPricesError } from '@/components/PricesErrorState';
import { Disclaimer } from '@/components/Disclaimer';
import { PerfHints } from '@/components/motion/PerfHints';

export const metadata: Metadata = {
  // Absolute base for Open Graph / Twitter image URLs (opengraph-image.png).
  metadataBase: new URL('https://alembic-exchange.vercel.app'),
  title: 'Alembic Exchange — paper-trade the periodic table',
  description:
    'Paper-trade real element and mineral commodities as glowing vials with fictional gold crowns. Educational simulation — not financial advice.',
};

export const viewport: Viewport = {
  themeColor: '#060a1a',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-ink font-sans text-fg antialiased">
        <Providers>
          <PerfHints />
          <Header soundToggle={<SoundToggle />} />
          <StorageWarningBanner />
          <MarketPricesError />
          <div className="flex-1">{children}</div>
          <Disclaimer />
        </Providers>
      </body>
    </html>
  );
}
