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
    question: "How does prompt-to-workflow compilation work?",
    answer:
      "Describe your desired automation in plain language. TriVisionX generates a typed workflow graph with D-pill triggers, AI Agent orchestrators, LLM sub-pods, logic branches, and app integrations you can edit visually.",
  },
  {
    value: "llm-providers",
    question: "Which AI LLM providers can I attach to AI Agents?",
    answer:
      "Connect Anthropic Claude, Google Gemini, OpenAI GPT-4o, Groq Llama 3.3, or local Ollama endpoints directly via modular circular sub-node ports on any AI Agent block.",
  },
  {
    value: "human-approval",
    question: "Does it support human-in-the-loop approvals and delays?",
    answer:
      "Yes. Add Wait & Approve stadium capsules between steps to pause execution until a team member approves via Slack or webhook callback.",
  },
  {
    value: "data-safety",
    question: "How are API keys, webhooks, and code nodes secured?",
    answer:
      "All third-party secrets stay encrypted inside your Fernet Brain Vault, webhooks verify HMAC-SHA256 signatures, outbound HTTP calls validate public SSRF-safe hosts, and Python code runs inside an AST-checked sandbox.",
  },
  {
    value: "chat-integration",
    question: "Can I launch automations directly from the AI Chat panel?",
    answer:
      "Yes. Type any automation idea in the Chat composer and click the Workflow action button to compile it straight into the visual Studio canvas.",
  },
];

export function FlowFAQ() {
  return (
    <section id="faq" className="px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-3xl">
        <FlowSectionHeader
          eyebrow="FAQ"
          title="Frequently asked questions"
          description="Everything you need to know about building and running workflows on TriVisionX."
        />
        <Accordion
          type="single"
          collapsible
          defaultValue="what-is-trivisionx"
          className="mt-10 space-y-2.5"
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
                  className="focus-visible:border-ring focus-visible:ring-ring/50 flex flex-1 cursor-pointer items-center justify-between gap-4 rounded-md py-4 text-left text-sm font-medium outline-none transition-all focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 sm:text-base [&>svg>path:last-child]:origin-center [&>svg>path:last-child]:transition-all [&>svg>path:last-child]:duration-200 [&[data-state=open]>svg]:rotate-180 [&[data-state=open]>svg>path:last-child]:rotate-90 [&[data-state=open]>svg>path:last-child]:opacity-0"
                >
                  {faq.question}
                  <PlusIcon className="pointer-events-none size-4 shrink-0 text-muted-foreground transition-transform duration-200" />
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
