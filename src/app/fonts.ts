import { Cinzel, Inter } from 'next/font/google';

/**
 * Apothecary display face for element symbols, headings and labels (Req 6.4).
 * Exposed as the CSS variable `--font-cinzel`, consumed by `--font-display`
 * in globals.css (Tailwind utility: `font-display`).
 */
export const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  display: 'swap',
  variable: '--font-cinzel',
});

/**
 * Readable sans-serif body face (Req 6.4).
 * Exposed as `--font-inter`, consumed by `--font-sans` in globals.css.
 */
export const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

/** Class string to put on <html> so both font variables are in scope. */
export const fontVariables = `${cinzel.variable} ${inter.variable}`;
