"use client";

import {
  Menu,
  ChevronDown,
  Zap,
  Globe,
  BrainCircuit,
  Check,
  ShieldCheck,
  GitMerge,
  Sparkles,
  Cpu,
  Flame,
  Server,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";

const CHATBOTS = [
  {
    name: "Gemini 2.5 Flash",
    icon: <Zap className="h-3.5 w-3.5 text-primary" />,
    desc: "Google DeepMind • Fast",
    badge: "FAST",
  },
  {
    name: "GPT-4o",
    icon: <Sparkles className="h-3.5 w-3.5 text-primary" />,
    desc: "OpenAI • Multimodal",
    badge: "PRO",
  },
  {
    name: "Claude Sonnet 4",
    icon: <BrainCircuit className="h-3.5 w-3.5 text-primary" />,
    desc: "Anthropic • Reasoning",
    badge: "NEW",
  },
  {
    name: "Llama 3.3 70B",
    icon: <Cpu className="h-3.5 w-3.5 text-primary" />,
    desc: "Groq • Ultra Speed",
    badge: "GROQ",
  },
  {
    name: "Mistral Large",
    icon: <Flame className="h-3.5 w-3.5 text-primary" />,
    desc: "Mistral AI • Enterprise",
    badge: null,
  },
  {
    name: "Command R+",
    icon: <Globe className="h-3.5 w-3.5 text-primary" />,
    desc: "Cohere • Cited RAG",
    badge: null,
  },
  {
    name: "Ollama Local",
    icon: <Server className="h-3.5 w-3.5 text-primary" />,
    desc: "Local Endpoint • Offline",
    badge: "LOCAL",
  },
];

export default function Header({
  sidebarCollapsed = false,
  setSidebarOpen = () => {},
  selectedBot = "Gemini 2.5 Flash",
  setSelectedBot = () => {},
  onToggleIntegrations = () => {},
  onOpenAuditLogs = () => {},
  onOpenWorkflows = () => {},
  user = null,
}) {
  void sidebarCollapsed;
  void onToggleIntegrations;
  const currentBot =
    CHATBOTS.find(
      (b) =>
        b.name === selectedBot ||
        b.name.toLowerCase().startsWith((selectedBot || "").toLowerCase()),
    ) || CHATBOTS[0];

  const userName =
    user?.name ||
    user?.full_name ||
    (user?.first_name || user?.last_name
      ? [user.first_name, user.last_name].filter(Boolean).join(" ")
      : "") ||
    user?.username ||
    (user?.email ? user.email.split("@")[0] : "") ||
    (typeof window !== "undefined" && localStorage.getItem("user_name")) ||
    "";

  const userInitials =
    user?.initials ||
    (userName && userName !== "User"
      ? userName
          .trim()
          .split(/[\s._-]+/)
          .filter(Boolean)
          .map((part) => part[0])
          .slice(0, 2)
          .join("")
          .toUpperCase()
      : "");

  return (
    <header className="sticky top-0 z-30 flex w-full items-center justify-between gap-2 border-b border-border/50 bg-background/85 px-3 py-2 backdrop-blur-md sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        <button
          onClick={() => setSidebarOpen(true)}
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-4 w-4" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 max-w-[180px] gap-2 rounded-xl px-2.5 text-xs font-medium text-foreground hover:bg-accent sm:max-w-none"
            >
              <span className="shrink-0">{currentBot.icon}</span>
              <span className="truncate font-semibold">{currentBot.name}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="z-50 max-h-[340px] w-[250px] overflow-y-auto rounded-xl border-border bg-popover p-1 text-popover-foreground shadow-lg"
          >
            <DropdownMenuLabel className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Select Model
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-border" />
            <div className="space-y-0.5">
              {CHATBOTS.map((bot) => (
                <DropdownMenuItem
                  key={bot.name}
                  onClick={() => setSelectedBot(bot.name)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors focus:bg-accent"
                >
                  <span className="shrink-0">{bot.icon}</span>
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-foreground">
                      {bot.name}
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
                      {bot.desc}
                    </span>
                  </div>
                  {(selectedBot === bot.name || currentBot.name === bot.name) && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                  )}
                </DropdownMenuItem>
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenWorkflows}
          className="h-8 gap-1.5 rounded-xl px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          title="Automation Studio"
        >
          <GitMerge className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Studio</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenAuditLogs}
          className="h-8 gap-1.5 rounded-xl px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          title="Audit Logs"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logs</span>
        </Button>

        {userName && (
          <div className="ml-1 flex items-center gap-2 border-l border-border/60 pl-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
              {user?.avatar_url || user?.picture ? (
                <img
                  src={user.avatar_url || user.picture}
                  alt={userName}
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitials || "U"
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
