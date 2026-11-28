import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
