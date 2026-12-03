import { FlowHero, FlowTrustedBrands } from "@/components/flow/flow-hero";
import { FlowPlatformSuite } from "@/components/flow/flow-platform-suite";
import { FlowFeatures } from "@/components/flow/flow-features";
import { FlowCoreConcept } from "@/components/flow/flow-core-concept";
import { FlowBenefits } from "@/components/flow/flow-benefits";
import { FlowFAQ } from "@/components/flow/flow-faq";
import { FlowCTA } from "@/components/flow/flow-cta";

export default function Home() {
  return (
    <>
      <FlowHero />
      <FlowTrustedBrands />
      <FlowPlatformSuite />
      <FlowFeatures />
      <FlowCoreConcept />
      <FlowBenefits />
      <FlowFAQ />
      <FlowCTA />
    </>
  );
}
