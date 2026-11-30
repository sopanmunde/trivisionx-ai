"use client";

import { useState, useEffect } from "react";
import {
  User,
  Settings,
  Plug,
  Cpu,
  Crown,
  BookOpen,
  HelpCircle,
  LogOut,
  ChevronRight,
  Sun,
  Moon,
  Monitor,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";

import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Separator } from "./ui/separator";
import { UserProfileModal } from "./UserProfileModal";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";

function PopoverMenuItem({
  icon: Icon,
  label,
  hint,
  badge,
  suffix,
  onClick,
  danger = false,
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ x: 2 }}
      transition={{ duration: 0.14 }}
      className={cn(
        "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
        danger
          ? "text-destructive hover:bg-destructive/10 focus-visible:bg-destructive/10"
          : "text-popover-foreground hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent"
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0 transition-colors",
          danger ? "text-destructive" : "text-muted-foreground group-hover:text-foreground"
        )}
      />
      <span className="flex-1 truncate font-medium">{label}</span>
      {hint && (
        <span className="text-[10px] font-mono text-muted-foreground">
          {hint}
        </span>
      )}
      {badge && (
        <Badge
          variant="secondary"
          className="h-4.5 px-1.5 text-[9.5px] font-mono font-semibold uppercase tracking-wide"
        >
          {badge}
        </Badge>
      )}
      {suffix}
    </motion.button>
  );
}

export default function SettingsPopover({
  children,
  onUserUpdate = () => { },
  onSelect = () => { },
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [user, setUser] = useState(null);

  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token || token === "demo_guest_token") return;
    let active = true;
    fetch(`${API_BASE_URL}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setUser(data);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [open]);

  const initials = user
    ? ((user.first_name?.[0] || "") + (user.last_name?.[0] || "")).toUpperCase() ||
    user.username?.[0]?.toUpperCase() ||
    "U"
    : "U";

  const displayName = user
    ? `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
    user.username ||
    "Workspace User"
    : "Workspace User";

  const email = user?.email || "Signed-in workspace account";
  const planName = user?.plan || "Free";
  const avatarSrc = user?.avatar_url || user?.picture || undefined;

  const navigateAction = (targetKey, routeFallback) => {
    setOpen(false);
    if (onSelect && targetKey) {
      onSelect(targetKey);
      return;
    }
    if (routeFallback) {
      router.push(routeFallback);
    } else if (targetKey === "setting" && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("open-dashboard-settings"));
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>{children}</PopoverTrigger>

        <PopoverContent
          className="w-72 p-0 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg"
          align="start"
          side="top"
          sideOffset={10}
          collisionPadding={16}
        >
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="flex flex-col"
              >
                {/* ── Profile Hero Header ──────────────────────────── */}
                <div className="relative overflow-hidden">
                  {/* Cover gradient */}
                  <div className="h-14 bg-gradient-to-br from-muted via-muted/70 to-muted/20">
                    <div className="absolute inset-0 h-14 bg-[radial-gradient(ellipse_80%_60%_at_15%_60%,hsl(var(--foreground)/0.07),transparent)]" />
                  </div>
                  {/* Identity */}
                  <div className="px-3.5 pb-3">
                    <div className="-mt-6 mb-2.5 flex items-end justify-between">
                      <div className="relative">
                        <Avatar className="size-12 border-2 border-popover ring-1 ring-border shadow-sm">
                          {avatarSrc && <AvatarImage src={avatarSrc} alt={displayName} className="object-cover" />}
                          <AvatarFallback className="bg-muted text-xs font-bold text-foreground font-mono">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-foreground ring-2 ring-popover" />
                      </div>
                      <Badge variant="outline" className="font-mono text-[9px] uppercase tracking-wider mb-0.5 capitalize">
                        {planName}
                      </Badge>
                    </div>
                    <div className="space-y-0.5">
                      <p className="truncate text-[13px] font-semibold tracking-tight text-foreground leading-tight">
                        {displayName}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">{email}</p>
                    </div>
                  </div>

                  {/* Upgrade bar */}
                  <div className="mx-3.5 mb-3.5 flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Sparkles className="size-3 text-muted-foreground shrink-0" />
                      <span className="truncate text-[11px] font-medium text-foreground">{planName} workspace</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setOpen(false); router.push("/pricing"); }}
                      className="shrink-0 cursor-pointer rounded-md border border-border bg-background px-2.5 py-0.5 font-mono text-[10px] font-semibold text-foreground transition-colors hover:bg-muted"
                    >
                      Upgrade
                    </button>
                  </div>
                </div>

                <Separator />

                {/* ── Account & Studio ─────────────────────────────── */}
                <div className="p-1.5 space-y-0.5">
                  <p className="px-2.5 pb-0.5 pt-1 font-mono text-[9px] uppercase tracking-widest text-muted-foreground/70">
                    Account &amp; Studio
                  </p>
                  <PopoverMenuItem
                    icon={User}
                    label="My Profile"
                    suffix={<ChevronRight className="size-3.5 text-muted-foreground" />}
                    onClick={() => { setOpen(false); setIsProfileOpen(true); }}
                  />
                  <PopoverMenuItem
                    icon={Settings}
                    label="Workspace Settings"
                    suffix={<ChevronRight className="size-3.5 text-muted-foreground" />}
                    onClick={() => navigateAction("setting")}
                  />
                  <PopoverMenuItem
                    icon={Plug}
                    label="Integrations &amp; MCP"
                    suffix={<ChevronRight className="size-3.5 text-muted-foreground" />}
                    onClick={() => navigateAction("integrations")}
                  />
                  <PopoverMenuItem
                    icon={Cpu}
                    label="AI Brain &amp; Models"
                    suffix={<ChevronRight className="size-3.5 text-muted-foreground" />}
                    onClick={() => navigateAction("brain")}
                  />
                </div>

                <Separator />

                {/* ── Theme Switcher ───────────────────────────────── */}
                <div className="px-3 py-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground/70">Theme</span>
                    <span className="font-mono text-[10px] capitalize text-foreground">{theme || "system"}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-muted/40 p-1">
                    {[
                      { id: "light", label: "Light", icon: Sun },
                      { id: "dark", label: "Dark", icon: Moon },
                      { id: "system", label: "Auto", icon: Monitor },
                    ].map((t) => {
                      const Icon = t.icon;
                      const active = (theme || "system") === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTheme(t.id)}
                          aria-pressed={active}
                          className={cn(
                            "relative flex items-center justify-center gap-1.5 rounded-md py-1.5 text-[11px] font-medium transition-colors cursor-pointer select-none",
                            active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {active && (
                            <motion.div
                              layoutId="settings-popover-theme-pill"
                              transition={{ type: "spring", stiffness: 360, damping: 30 }}
                              className="absolute inset-0 rounded-md bg-card border border-border shadow-2xs"
                            />
                          )}
                          <Icon className="relative z-10 size-3.5 shrink-0" />
                          <span className="relative z-10">{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Separator />

                {/* ── Resources ────────────────────────────────────── */}
                <div className="p-1.5 space-y-0.5">
                  <p className="px-2.5 pb-0.5 pt-1 font-mono text-[9px] uppercase tracking-widest text-muted-foreground/70">
                    Resources
                  </p>
                  <PopoverMenuItem
                    icon={Crown}
                    label="Subscription &amp; Plan"
                    badge="PRO"
                    onClick={() => { setOpen(false); router.push("/pricing"); }}
                  />
                  <PopoverMenuItem
                    icon={BookOpen}
                    label="Documentation"
                    suffix={<ChevronRight className="size-3.5 text-muted-foreground" />}
                    onClick={() => { setOpen(false); router.push("/docs"); }}
                  />
                  <PopoverMenuItem
                    icon={HelpCircle}
                    label="Help &amp; Support"
                    suffix={<ChevronRight className="size-3.5 text-muted-foreground" />}
                    onClick={() => { setOpen(false); router.push("/contact"); }}
                  />
                </div>

                <Separator />

                {/* ── Sign Out ─────────────────────────────────────── */}
                <div className="p-1.5">
                  <PopoverMenuItem
                    icon={LogOut}
                    label="Log out"
                    danger
                    onClick={() => {
                      localStorage.removeItem("token");
                      localStorage.removeItem("is_demo");
                      document.cookie = "auth_token=; path=/; max-age=0";
                      document.cookie = "is_demo=; path=/; max-age=0";
                      window.location.href = "/login";
                    }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </PopoverContent>

        <UserProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          onUpdate={onUserUpdate}
        />
      </Popover>
    </>
  );
}
