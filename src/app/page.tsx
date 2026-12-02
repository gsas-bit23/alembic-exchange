// Landing page (redesign Req R2): hero, live stats, how it works, features,
// live exchange preview, FAQ and final CTA. The trading shelf itself lives
// at /exchange. Server component; animated sections are client components.
import { Hero } from '@/components/landing/Hero';
import { LiveStatsStrip } from '@/components/landing/LiveStatsStrip';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { FeatureGrid } from '@/components/landing/FeatureGrid';
import { ExchangePreview } from '@/components/landing/ExchangePreview';
import { Faq } from '@/components/landing/Faq';
import { FinalCta } from '@/components/landing/FinalCta';

export default function Home() {
  return (
    <main>
      <Hero />
      <LiveStatsStrip />
      <HowItWorks />
      <FeatureGrid />
      <ExchangePreview />
      <Faq />
      <FinalCta />
    </main>
  );
}
