"use client";

import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { PlusIcon } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
} from "@/components/ui/accordion";
import { FlowSectionHeader } from "./flow-section-header";

const faqs = [
  {
    value: "what-is-trivisionx",
    question: "What is TriVisionX?",
    answer:
      "TriVisionX is a platform that helps you orchestrate agents, monitor performance, and manage your product and customer data from a single dashboard.",
  },
  {
    value: "how-it-helps",
    question: "How does TriVisionX help my business?",
    answer:
      "It brings your metrics, workflows, and insights together so your team can move faster, make informed decisions, and spend less time on repetitive tasks.",
  },
  {
    value: "multiple-products",
    question: "Can I track multiple products at once?",
    answer:
      "Yes. You can create separate workspaces for each product or team and switch between them without losing any historical data.",
  },
  {
    value: "technical-knowledge",
    question: "Do I need technical knowledge to use it?",
    answer:
      "No. The interface is designed for non-technical teams, with ready-to-use templates and clear guided setup for every workflow.",
  },
  {
    value: "data-safety",
    question: "Is my data safe with TriVisionX?",
    answer:
      "Your data is encrypted in transit and at rest, with role-based access controls and audit logs available on every plan.",
  },
  {
    value: "free-trial",
    question: "Does TriVisionX offer a free trial?",
    answer:
      "Yes. The Essential plan is free forever, and every paid plan starts with a 14-day trial — no credit card required.",
  },
];

export function FlowFAQ() {
  return (
    <section id="faq" className="px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8 lg:pb-24">
      <div className="mx-auto max-w-3xl">
        <FlowSectionHeader
          eyebrow="FAQ"
          title="Frequently asked questions"
          description="Here are some quick answers to help you understand how TriVisionX powers your product success."
        />
        <Accordion
          type="single"
          collapsible
          defaultValue="what-is-trivisionx"
          className="mt-12 space-y-2.5"
        >
          {faqs.map((faq) => (
            <AccordionItem
              key={faq.value}
              value={faq.value}
              className="rounded-xl border border-b bg-card px-5 shadow-xs transition-shadow data-[state=open]:shadow-sm"
            >
              <AccordionPrimitive.Header className="flex">
                <AccordionPrimitive.Trigger
                  data-slot="accordion-trigger"
                  className="focus-visible:border-ring focus-visible:ring-ring/50 flex flex-1 items-center justify-between gap-4 rounded-md py-4 text-left text-sm font-medium sm:text-base transition-all outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&>svg>path:last-child]:origin-center [&>svg>path:last-child]:transition-all [&>svg>path:last-child]:duration-200 [&[data-state=open]>svg]:rotate-180 [&[data-state=open]>svg>path:last-child]:rotate-90 [&[data-state=open]>svg>path:last-child]:opacity-0"
                >
                  {faq.question}
                  <PlusIcon className="text-muted-foreground pointer-events-none size-4 shrink-0 transition-transform duration-200" />
                </AccordionPrimitive.Trigger>
              </AccordionPrimitive.Header>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
