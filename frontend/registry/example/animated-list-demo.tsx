"use client";

import { cn } from "@/lib/utils";
import { AnimatedList } from "@/components/magicui/animated-list";

interface Item {
  name: string;
  description: string;
  badge: string;
  time: string;
}

const rawNotifications: Item[] = [
  {
    name: "Research graph completed",
    description: "Cited Markdown synthesis assembled (Preview)",
    time: "2m ago",
    badge: "01",
  },
  {
    name: "Agent pipeline dispatched",
    description: "Planner → Retriever → Citation Auditor (Preview)",
    time: "5m ago",
    badge: "02",
  },
  {
    name: "Pinecone MMR query indexed",
    description: "User-scoped namespace updated · λ=0.75 (Preview)",
    time: "12m ago",
    badge: "03",
  },
  {
    name: "Kanban task created",
    description: "Follow-up review scheduled in workspace (Preview)",
    time: "20m ago",
    badge: "04",
  },
  {
    name: "Report export compiled",
    description: "Structured PDF & DOCX artifact prepared (Preview)",
    time: "32m ago",
    badge: "05",
  },
];

const notifications = Array.from({ length: 6 }, () => rawNotifications).flat();

const Notification = ({ name, description, badge, time }: Item) => {
  return (
    <figure
      className={cn(
        "relative mx-auto min-h-fit w-full max-w-[400px] cursor-pointer overflow-hidden rounded-xl p-3",
        "transition-all duration-200 ease-in-out hover:scale-[102%]",
        "border border-border bg-card/90 shadow-sm backdrop-blur-sm",
        "dark:bg-card/70 dark:border-border/60"
      )}
    >
      <div className="flex flex-row items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted font-mono text-[11px] font-semibold text-foreground shadow-xs">
          <span>{badge}</span>
        </div>
        <div className="flex flex-col overflow-hidden text-left">
          <figcaption className="flex flex-row items-center text-sm font-semibold text-foreground whitespace-pre">
            <span className="truncate">{name}</span>
            <span className="mx-1 text-muted-foreground/60">·</span>
            <span className="text-[11px] font-normal text-muted-foreground shrink-0">{time}</span>
          </figcaption>
          <p className="truncate text-xs text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
    </figure>
  );
};

export default function AnimatedListDemo({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex h-[300px] w-full flex-col overflow-hidden p-2",
        className
      )}
    >
      <AnimatedList>
        {notifications.map((item, idx) => (
          <Notification {...item} key={idx} />
        ))}
      </AnimatedList>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-background to-transparent" />
    </div>
  );
}

