import { Bot, Cpu, KeyRound, Layers, Webhook, Workflow } from "lucide-react";
import { BrandLogo } from "./brand-logos";
import { cn } from "@/lib/utils";

const modules = [
  { label: "Multi-Agent Chat", icon: Bot },
  { label: "Automation Studio", icon: Workflow },
  { label: "LLM Brain Vault", icon: Cpu },
  { label: "Webhooks & Crons", icon: Webhook },
  { label: "Knowledge & RAG", icon: Layers },
  { label: "Security & OAuth2", icon: KeyRound },
];

const supportedTech: Array<{
  brand: "gemini" | "anthropic" | "openai" | "pinecone" | "mongodb" | "python";
  name: string;
  role: string;
}> = [
  { brand: "gemini", name: "Google Gemini", role: "Multimodal OCR & Chat" },
  { brand: "anthropic", name: "Anthropic Claude", role: "Reasoning & Coding" },
  { brand: "openai", name: "OpenAI GPT-4o", role: "Multimodal Synthesis" },
  { brand: "pinecone", name: "Pinecone", role: "MMR Vector Retrieval" },
  { brand: "mongodb", name: "MongoDB", role: "Async State Store" },
  { brand: "python", name: "Python Sandbox", role: "Safe AST Execution" },
];

export function FlowDashboard({
  className,
}: {
  className?: string;
  chartId?: string;
}) {
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-2xl border bg-card p-5 text-card-foreground shadow-sm",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Platform Architecture
          </p>
          <p className="text-sm font-semibold">Core Runtime Capabilities</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {modules.map((m) => (
            <span
              key={m.label}
              className="inline-flex items-center gap-1 rounded-full border bg-muted/40 px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground"
            >
              <m.icon className="size-3 text-foreground" />
              {m.label}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {supportedTech.map((tech) => (
          <div
            key={tech.name}
            className="flex items-center gap-3 rounded-xl border bg-background/70 p-3"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card">
              <BrandLogo brand={tech.brand} className="size-4.5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">
                {tech.name}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {tech.role}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
