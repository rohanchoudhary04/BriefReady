import {
  FeaturesSection,
  FinalCtaSection,
  HeroSection,
  HowItWorksSection,
  LandingFooter,
  ProductPreviewSection,
  TrustValueSection,
} from '@/components/landing';
import { PublicHeader } from '@/components/layout/PublicHeader';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172033]">
      <PublicHeader />
      <main>
        <HeroSection />
        <TrustValueSection />
        <FeaturesSection />
        <HowItWorksSection />
        <ProductPreviewSection />
        <FinalCtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
