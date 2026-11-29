"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TriVisionXLogo } from "@/components/TriVisionXLogo";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";

const navItems = [
  { label: "Features", href: "/#features" },
  { label: "Benefits", href: "/#benefits" },
  { label: "Testimonials", href: "/#testimonials" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Blog", href: "/blog" },
];

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    try {
      const token = localStorage.getItem("token");
      const hasRealToken = token && token !== "demo_guest_token";
      const hasAuthCookie = document.cookie
        .split("; ")
        .some(
          (c) =>
            c.startsWith("auth_token=") &&
            c.split("=")[1] &&
            c.split("=")[1] !== "demo_guest_token",
        );

      if (hasRealToken || hasAuthCookie) {
        setIsLoggedIn(true);
        const savedName = localStorage.getItem("user_name");
        if (savedName) setDisplayName(savedName);
      }
    } catch {}
  }, []);

  return (
    <header className="sticky top-0 z-50 h-16 w-full border-b bg-background/85 backdrop-blur-xl">
      <nav className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/#home" className="flex shrink-0 items-center gap-2">
          <TriVisionXLogo size="sm" showWordmark={false} animate={false} />
          <span className="text-sm font-bold tracking-tight">
            TriVisionX <span className="font-medium text-muted-foreground">AI</span>
          </span>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <AnimatedThemeToggler
            variant="circle"
            title="Toggle theme"
            aria-label="Toggle theme"
            className="flex size-8 items-center justify-center rounded-full border bg-background transition-colors hover:bg-accent"
          />
          {isLoggedIn ? (
            <Button asChild size="sm" className="rounded-full px-4 text-xs">
              <Link href="/dashboard">
                <span>{displayName || "Dashboard"}</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </Button>
          ) : (
            <>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
              >
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild size="sm" className="rounded-full px-4 text-xs">
                <Link href="/dashboard">Try demo</Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <AnimatedThemeToggler
            variant="circle"
            title="Toggle theme"
            aria-label="Toggle theme"
            className="flex size-8 items-center justify-center rounded-full border bg-background"
          />
          <button
            type="button"
            className="flex size-8 items-center justify-center rounded-full border bg-background"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="absolute left-0 right-0 top-full border-b bg-background/95 p-4 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t" />
            {!isLoggedIn && (
              <Button
                asChild
                variant="ghost"
                className="justify-start text-muted-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Link href="/login">Login</Link>
              </Button>
            )}
            <Button
              asChild
              className="justify-between rounded-full"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Link href="/dashboard">
                <span>Try demo</span>
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
