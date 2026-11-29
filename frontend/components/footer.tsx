"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TriVisionXLogo } from "./TriVisionXLogo";
import { Button } from "@/components/ui/button";

const footerLinks = {
  Company: [
    { label: "Testimonials", href: "/#testimonials" },
    { label: "Features", href: "/#features" },
    { label: "Benefits", href: "/#benefits" },
    { label: "Pricing", href: "/#pricing" },
    { label: "Blog", href: "/blog" },
  ],
  Help: [
    { label: "Customer Support", href: "/contact" },
    { label: "Documentation", href: "/docs" },
    { label: "Terms & Conditions", href: "/terms" },
    { label: "Privacy Policy", href: "/privacy" },
  ],
};

export function Footer() {
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer className="border-t bg-background">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr_1.5fr]">
          <div>
            <Link href="/#home" className="flex items-center gap-2">
              <TriVisionXLogo size="sm" showWordmark animate={false} />
            </Link>
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-muted-foreground">
              TriVisionX centralizes your agents, workflows, and customer data in
              one simple, real-time dashboard built for growing teams.
            </p>
          </div>
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-xs font-semibold">{title}</h4>
              <ul className="mt-4 space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h4 className="text-xs font-semibold">Subscribe to newsletter</h4>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Product updates, practical guides, and workflow tips. No spam.
            </p>
            <form
              className="mt-4 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setSubscribed(true);
              }}
            >
              <input
                type="email"
                required
                placeholder="you@company.com"
                aria-label="Email address"
                className="h-9 min-w-0 flex-1 rounded-md border bg-background px-3 text-xs outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40"
              />
              <Button type="submit" size="icon" className="size-9 rounded-md">
                <ArrowRight className="size-4" />
              </Button>
            </form>
            {subscribed && (
              <p className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400">
                Thanks for subscribing!
              </p>
            )}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-muted-foreground">
            © {new Date().getFullYear()} TriVisionX. All rights reserved | Built
            to empower product teams worldwide.
          </p>
          <div className="flex flex-wrap gap-4 text-[11px] text-muted-foreground">
            <a
              href="https://github.com/sopanmunde/trivisionx-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-foreground"
            >
              GitHub
            </a>
            <Link href="/blog" className="transition-colors hover:text-foreground">
              Medium
            </Link>
            <Link href="/about" className="transition-colors hover:text-foreground">
              About
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
