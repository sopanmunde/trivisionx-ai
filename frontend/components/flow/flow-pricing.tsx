"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { FlowSectionHeader } from "./flow-section-header";

const plans = [
  {
    name: "Essential Plan",
    description: "Perfect for solo founders and small teams",
    monthly: 0,
    yearly: 0,
    cta: "Basic Access",
    featured: false,
    features: [
      "1 user seat",
      "Real-time product analytics",
      "Up to 1K tracked users",
      "Basic revenue insights",
      "Email support",
    ],
  },
  {
    name: "Advanced Plan",
    description: "Built for small businesses that are scaling",
    monthly: 19,
    yearly: 15,
    cta: "Premium Access",
    featured: true,
    features: [
      "Up to 10 user seats",
      "Advanced sales & engagement reports",
      "Up to 10K tracked users",
      "Smart growth insights",
      "API & integrations",
      "Team collaboration tools",
    ],
  },
  {
    name: "Pro Plan",
    description: "Designed for growing teams and business",
    monthly: 49,
    yearly: 39,
    cta: "Elite Access",
    featured: false,
    features: [
      "Up to 25 user seats",
      "Advanced automation workflows",
      "Up to 50K tracked users",
      "Predictive growth insights",
      "Priority email & chat support",
    ],
  },
];

export function FlowPricing() {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");

  return (
    <section id="pricing" className="px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-6xl">
        <FlowSectionHeader
          eyebrow="Pricing"
          title="Pricing Details"
          description="A comprehensive breakdown of our pricing plans to help you make the best choice."
        >
          <p className="mt-6 text-xs font-medium text-primary">
            Flat 20% off for the first 250 users
          </p>
          <div className="mt-5 inline-flex rounded-full border bg-muted/50 p-1">
            {(["monthly", "yearly"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={billing === option}
                onClick={() => setBilling(option)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-medium capitalize transition-colors",
                  billing === option
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </FlowSectionHeader>
        <div className="mt-12 grid items-stretch gap-4 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className={cn(
                "relative flex flex-col gap-0 overflow-visible py-6 shadow-xs",
                plan.featured && "border-primary shadow-md",
              )}
            >
              {plan.featured && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-0.5 text-[10px] font-medium">
                  Trending
                </Badge>
              )}
              <CardHeader className="px-6 pb-0">
                <CardTitle className="text-base font-semibold">{plan.name}</CardTitle>
                <CardDescription className="text-xs">
                  {plan.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col px-6 pt-6">
                <div className="flex items-end gap-1">
                  <span className="text-4xl font-semibold tracking-tight">
                    ${billing === "monthly" ? plan.monthly : plan.yearly}
                  </span>
                  <span className="pb-1 text-xs text-muted-foreground">/month</span>
                </div>
                {billing === "yearly" && plan.yearly > 0 && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Billed yearly · save 20%
                  </p>
                )}
                <Button
                  asChild
                  className="mt-6 w-full rounded-full"
                  variant={plan.featured ? "default" : "outline"}
                >
                  <Link href="/signup">{plan.cta}</Link>
                </Button>
                <div className="mt-6 border-t pt-6">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    What&apos;s included
                  </p>
                  <ul className="mt-4 space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm">
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
