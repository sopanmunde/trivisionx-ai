import { FlowHero, FlowTrustedBrands } from "@/components/flow/flow-hero";
import { FlowFeatures } from "@/components/flow/flow-features";
import { FlowBenefits } from "@/components/flow/flow-benefits";
import { FlowTestimonials } from "@/components/flow/flow-testimonials";
import { FlowPricing } from "@/components/flow/flow-pricing";
import { FlowFAQ } from "@/components/flow/flow-faq";
import { FlowCTA } from "@/components/flow/flow-cta";

export default function Home() {
  return (
    <>
      <FlowHero />
      <FlowTrustedBrands />
      <FlowFeatures />
      <FlowBenefits />
      <FlowTestimonials />
      <FlowPricing />
      <FlowFAQ />
      <FlowCTA />
    </>
  );
}
