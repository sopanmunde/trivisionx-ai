import { Star } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Marquee } from "@/components/magicui/marquee";
import { FlowSectionHeader } from "./flow-section-header";

const testimonials = [
  {
    name: "Emily Watson",
    username: "@emilywatson",
    body: "Finally, a dashboard that shows everything that matters — agents, documents, and revenue in one clean view. We make decisions much faster.",
  },
  {
    name: "Alex Rivera",
    username: "@alexrivera",
    body: "The interface is incredibly intuitive and the tools are practical. We cut our research cycle almost in half since making the switch.",
  },
  {
    name: "Marcus Johnson",
    username: "@marcusjohnson",
    body: "Seamless integrations streamlined my daily workflow. I can manage tasks, track clients, and schedule follow-ups without leaving the platform.",
  },
  {
    name: "Sarah Chen",
    username: "@sarahchen",
    body: "From onboarding to daily usage, everything feels well thought out. Components are polished, consistent, and production-ready.",
  },
  {
    name: "Ncdai",
    username: "@ncdai",
    body: "Clean design and sensible defaults make a huge difference. The documentation is clear and saved me hours during setup.",
  },
  {
    name: "Lisa Thompson",
    username: "@lisathompson",
    body: "I've used many platforms, but this one strikes the perfect balance between flexibility and design quality.",
  },
  {
    name: "Priya Shah",
    username: "@priyashah",
    body: "Our whole team adopted it in a week. The real-time insights make it easy to spot issues before they become problems.",
  },
  {
    name: "James Roy",
    username: "@jamesroy",
    body: "The workflow canvas is a game changer. We mapped our entire operation without writing a single line of code.",
  },
  {
    name: "Monica Reeves",
    username: "@monicareeves",
    body: "Support is responsive, the product is reliable, and the reporting is exactly what we needed to scale.",
  },
];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
}

function TestimonialCard({ item }: { item: (typeof testimonials)[number] }) {
  return (
    <figure className="w-full rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="size-3 fill-amber-400 text-amber-400" />
        ))}
      </div>
      <blockquote className="mt-3 text-sm leading-relaxed text-foreground/90">
        {item.body}
      </blockquote>
      <figcaption className="mt-4 flex items-center gap-2.5 border-t pt-3">
        <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
          {initials(item.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">{item.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {item.username}
          </p>
        </div>
      </figcaption>
    </figure>
  );
}

export function FlowTestimonials() {
  const columns = [
    testimonials.slice(0, 3),
    testimonials.slice(3, 6),
    testimonials.slice(6, 9),
  ];

  return (
    <section id="testimonials" className="px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-6xl space-y-12 sm:space-y-16">
        <FlowSectionHeader
          eyebrow="Testimonials"
          title="Trusted by People Who Work Smarter"
          description="Real stories from teams who simplified their workflows and grew faster with TriVisionX."
        />
        <div className="grid gap-4 md:grid-cols-3">
          {columns.map((column, index) => (
            <Marquee
              key={index}
              vertical
              pauseOnHover
              repeat={2}
              className="h-[420px] [--duration:34s] [--gap:1rem]"
            >
              {column.map((item) => (
                <TestimonialCard key={item.name} item={item} />
              ))}
            </Marquee>
          ))}
        </div>
        <div className="flex flex-col items-center gap-4 border-t pt-10 text-center">
          <div>
            <p className="text-3xl font-semibold">4.5</p>
            <p className="text-xs text-muted-foreground">Stars out of 5</p>
          </div>
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/contact">View all testimonials</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
