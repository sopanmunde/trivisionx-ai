"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Info, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AccessTier {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  architectureNote: string;
  highlighted?: boolean;
  capabilities: { label: string; detail: string }[];
  ctaLabel: string;
  ctaHref: string;
  ctaVariant: "default" | "outline";
}

const ACCESS_TIERS: AccessTier[] = [
  {
    id: "developer",
    name: "Developer",
    badge: "Personal BYOK",
    tagline: "Single-workspace research, multi-model routing, and local Ollama / LM Studio integration using your own API keys.",
    architectureNote: "Fernet-encrypted keys + user-scoped Pinecone namespace",
    capabilities: [
      {
        label: "Fernet-Encrypted BYOK Vault",
        detail: "Store API credentials for Gemini, OpenAI, Claude, Groq, Mistral, and Cohere.",
      },
      {
        label: "Local Runtime Endpoints",
        detail: "Connect private Ollama or LM Studio inference servers directly.",
      },
      {
        label: "LangGraph Core Workflows",
        detail: "Run Research, Competitive Matrix, Coding, and Summary graphs.",
      },
      {
        label: "Multi-Format Exports",
        detail: "Compile deliverables via PDF, DOCX, and XLSX report generators.",
      },
    ],
    ctaLabel: "Get Access",
    ctaHref: "/signup",
    ctaVariant: "outline",
  },
  {
    id: "team-preview",
    name: "Team Preview",
    badge: "Connected Workbench",
    tagline: "End-to-end research-to-execution workspace uniting RAG knowledge, Markdown Notes, Tasks, Calendar, Email, and Audio.",
    architectureNote: "Full FastAPI workbench + SSE real-time orchestration",
    highlighted: true,
    capabilities: [
      {
        label: "Everything in Developer",
        detail: "Full BYOK gateway, local runtime support, and all specialized StateGraphs.",
      },
      {
        label: "Pinecone MMR Hybrid Retrieval",
        detail: "Semantic document indexing (λ=0.75) with Gemini Vision OCR fallback.",
      },
      {
        label: "Unified Productivity Modules",
        detail: "Markdown Notes, Kanban Tasks, Calendar Scheduler, and Email Draft Co-Pilot.",
      },
      {
        label: "Voice & Delivery Adapters",
        detail: "Speech-to-text transcription, TTS playback, and Slack/Teams/Notion/Confluence exports.",
      },
    ],
    ctaLabel: "Get Access",
    ctaHref: "/signup",
    ctaVariant: "default",
  },
  {
    id: "self-hosted",
    name: "Self-Hosted",
    badge: "Private Deployment",
    tagline: "Run the Next.js frontend and FastAPI orchestrator inside your own infrastructure with full datastore ownership.",
    architectureNote: "Private MongoDB, Redis, and isolated vector deployment",
    capabilities: [
      {
        label: "Source & Container Deployment",
        detail: "Deploy FastAPI backend and Next.js App Router inside your VPC.",
      },
      {
        label: "Dedicated Storage Topology",
        detail: "Connect organizational MongoDB, Redis caches, and Pinecone indexes.",
      },
      {
        label: "Audit Logs & Governance",
        detail: "Inspect structured execution traces via /api/audit-logs.",
      },
      {
        label: "Architecture Advisory",
        detail: "Direct engineering guidance for custom model gateways and integrations.",
      },
    ],
    ctaLabel: "Contact Us",
    ctaHref: "/contact",
    ctaVariant: "outline",
  },
];

export function Pricing() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="pricing"
      data-section-label="Access"
      className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8 bg-background text-foreground overflow-hidden border-t border-border/40"
    >
      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14 space-y-4 max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border/80 bg-card/80 text-muted-foreground text-[11px] font-mono tracking-wider uppercase shadow-2xs">
            <KeyRound className="w-3.5 h-3.5 text-foreground" />
            <span>ACT 09 // COMPUTE &amp; ACCESS TIERS</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
            Choose how you build.
          </h2>

          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
            Descriptive deployment modes matching TriVisionX AI&apos;s bring-your-own-key architecture and workspace capabilities.
          </p>
        </motion.div>

        {/* Access Tier Grid */}
        <TooltipProvider delayDuration={120}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {ACCESS_TIERS.map((tier, idx) => (
              <motion.div
                key={tier.id}
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="flex"
              >
                <Card
                  className={`w-full flex flex-col justify-between rounded-3xl backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 shadcn-specular-rim ${
                    tier.highlighted
                      ? "border-primary/80 bg-card shadow-2xl ring-2 ring-ring/30"
                      : "border-border/80 bg-card/80 shadow-lg hover:border-foreground/30"
                  }`}
                >
                  <div className="space-y-6">
                    <CardHeader className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={tier.highlighted ? "default" : "secondary"}
                          className="rounded-full font-mono text-[10px] uppercase tracking-wider"
                        >
                          {tier.badge}
                        </Badge>
                        {tier.highlighted && (
                          <span className="font-mono text-[10px] uppercase tracking-wider text-foreground font-semibold">
                            Recommended Scope
                          </span>
                        )}
                      </div>

                      <CardTitle className="text-2xl font-semibold tracking-tight text-foreground">
                        {tier.name}
                      </CardTitle>

                      <CardDescription className="text-sm leading-relaxed">
                        {tier.tagline}
                      </CardDescription>

                      <div className="pt-1">
                        <div className="rounded-xl border border-border/70 bg-muted/40 px-3 py-2 font-mono text-[11px] text-muted-foreground">
                          {tier.architectureNote}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3">
                      {tier.capabilities.map((cap) => (
                        <div key={cap.label} className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-foreground shrink-0 mt-0.5" />
                            <span className="text-xs sm:text-sm text-foreground leading-snug">
                              {cap.label}
                            </span>
                          </div>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                aria-label={`Details for ${cap.label}`}
                                className="text-muted-foreground hover:text-foreground shrink-0 mt-0.5"
                              >
                                <Info className="w-3.5 h-3.5" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-xs text-xs">
                              {cap.detail}
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      ))}
                    </CardContent>
                  </div>

                  <CardFooter className="pt-4 border-t border-border/60">
                    <Button
                      asChild
                      size="lg"
                      variant={tier.ctaVariant}
                      className="w-full rounded-xl h-11 font-medium gap-2"
                    >
                      <Link href={tier.ctaHref}>
                        <span>{tier.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
        </TooltipProvider>
      </div>
    </section>
  );
}
