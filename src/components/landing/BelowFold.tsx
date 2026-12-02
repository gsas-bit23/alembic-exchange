'use client';
// Below-the-fold landing sections, code-split into their own chunks (R6).
// `next/dynamic` keeps server rendering, so the static HTML still contains
// every section; their JavaScript loads separately from the hero's and
// hydrates when it arrives.
import dynamic from 'next/dynamic';

export const ExchangePreview = dynamic(() => import('./ExchangePreview').then((m) => m.ExchangePreview));
export const Faq = dynamic(() => import('./Faq').then((m) => m.Faq));
export const FinalCta = dynamic(() => import('./FinalCta').then((m) => m.FinalCta));
