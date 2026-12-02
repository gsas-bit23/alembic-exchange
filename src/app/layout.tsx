import type { Metadata } from 'next';
import './globals.css';
import { fontVariables } from './fonts';
import { Providers } from '@/components/providers/Providers';
import { Header } from '@/components/Header';
import { SoundToggle } from '@/components/SoundToggle';
import { StorageWarningBanner } from '@/components/StorageWarningBanner';
import { MarketPricesError } from '@/components/PricesErrorState';
import { Disclaimer } from '@/components/Disclaimer';

export const metadata: Metadata = {
  title: 'Alembic Exchange',
  description:
    'A haunted paper-trading market of elemental vials. Educational simulation — not financial advice.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="flex min-h-screen flex-col bg-night font-sans text-parchment antialiased">
        <Providers>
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
