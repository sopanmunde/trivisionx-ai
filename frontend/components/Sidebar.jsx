"use client";
import { motion, AnimatePresence } from "framer-motion";
import {
  PanelLeftClose,
  PanelLeftOpen,
  SearchIcon,
  Plus,
  FolderIcon,
  FileText,
  Settings,
  PenSquare,
  ChevronDown,
  Mail,
  Key,
  Brain,
  Calendar,
  BookOpen,
  Globe,
  ImageIcon,
  CheckSquare,
  Plug,
  GitMerge,
} from "lucide-react";
import { TriVisionXLogo } from "./TriVisionXLogo";
import ConversationRow from "./ConversationRow";
import FolderRow from "./FolderRow";
import TemplateRow from "./TemplateRow";
import FolderPopover from "./CreateFolderModal";
import TemplatePopover from "./CreateTemplateModal";
import SearchPopover from "./SearchModal";
import SettingsPopover from "./SettingsPopover";
import { Card } from "./ui/card";
import { AnimatedThemeToggler } from "./ui/animated-theme-toggler";
import { cls } from "./utils";
import { useState, useEffect, forwardRef } from "react";

function loadLS(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const v = localStorage.getItem(key);
    return v !== null ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

function saveLS(key, value) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { }
}

const RAIL_BTN_BASE =
  "inline-flex size-9 items-center justify-center rounded-md border transition-colors duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

function CollapsedSidebar({
  setSidebarCollapsed,
  createNewChat,
  conversations,
  selectedId,
  onSelect,
  onUserUpdate,
  user,
  userInitials,
}) {
  const quickRoutes = [
    { id: "email", label: "Email Dashboard", icon: Mail },
    { id: "brain", label: "Brain Intelligence", icon: Brain },
    { id: "workflows", label: "Automation Studio", icon: GitMerge },
    { id: "competitive", label: "Competitive Intelligence", icon: Globe },
    { id: "memory", label: "Memory Timeline", icon: BookOpen },
    {
      id: "integrations",
      label: "Plugins & Integrations",
      icon: Plug,
      matches: ["integrations", "plugins"],
    },
    { id: "notes", label: "Notes", icon: FileText },
  ];

  return (
    <aside
      data-slot="sidebar"
      data-sidebar="sidebar"
      className="z-50 hidden md:flex h-full w-[58px] shrink-0 flex-col transition-[width] duration-200"
    >
      <Card className="flex h-full min-h-0 w-full flex-1 flex-col gap-0 rounded-none border-y-0 border-l-0 border-r border-border py-0 shadow-xs md:rounded-xl md:border hover:border-border-strong">
        <div className="flex items-center justify-center border-b border-border/70 bg-muted/25 dark:bg-white/[0.02] px-2 py-3">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            title="Open sidebar"
            aria-label="Open sidebar"
            className={cls(
              RAIL_BTN_BASE,
              "border-transparent text-muted-foreground hover:border-border hover:bg-accent/70 hover:text-foreground"
            )}
          >
            <PanelLeftOpen className="size-4" />
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center gap-1.5 overflow-y-auto scrollbar-none py-3 px-2">
          <button
            type="button"
            onClick={createNewChat}
            title="New Chat"
            aria-label="New Chat"
            className={cls(
              RAIL_BTN_BASE,
              "border-border bg-muted/45 dark:bg-white/[0.05] text-foreground hover:border-border-strong hover:bg-accent shadow-2xs"
            )}
          >
            <PenSquare className="size-4" />
          </button>

          <SearchPopover
            conversations={conversations}
            onSelect={onSelect}
            createNewChat={createNewChat}
          >
            <button
              type="button"
              title="Search"
              aria-label="Search conversations"
              className={cls(
                RAIL_BTN_BASE,
                "border-transparent text-muted-foreground hover:border-border hover:bg-accent/70 hover:text-foreground"
              )}
            >
              <SearchIcon className="size-4" />
            </button>
          </SearchPopover>

          <div role="separator" className="my-1.5 h-px w-6 bg-border/80" />

          {quickRoutes.map((item) => {
            const Icon = item.icon;
            const isActive = item.matches
              ? item.matches.includes(selectedId)
              : selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                title={item.label}
                aria-label={item.label}
                className={cls(
                  RAIL_BTN_BASE,
                  isActive
                    ? "border-border bg-accent text-foreground shadow-2xs"
                    : "border-transparent text-muted-foreground hover:border-border/70 hover:bg-accent/60 hover:text-foreground"
                )}
              >
                <Icon className="size-4" />
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-2 border-t border-border/70 bg-muted/20 dark:bg-white/[0.02] py-3 px-2">
          <AnimatedThemeToggler
            title="Toggle Theme"
            className={cls(
              RAIL_BTN_BASE,
              "border-transparent text-muted-foreground hover:border-border hover:bg-accent/70 hover:text-foreground [&_svg]:size-4"
            )}
          />
          <SettingsPopover onUserUpdate={onUserUpdate} onSelect={onSelect}>
            <button
              type="button"
              aria-label="Account Settings"
              title={user?.name || user?.username || "Account Settings"}
              className="flex size-8.5 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold text-foreground transition-colors duration-150 hover:border-border-strong hover:bg-accent active:scale-[0.98] cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-white/[0.08] dark:border-white/15"
            >
              {user?.avatar_url || user?.picture ? (
                <img
                  src={user.avatar_url || user.picture}
                  alt={userInitials || "U"}
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitials || "U"
              )}
            </button>
          </SettingsPopover>
        </div>
      </Card>
    </aside>
  );
}

const AddBtn = forwardRef(({ title, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    {...props}
    aria-label={title}
    title={title}
    className="group inline-flex size-6 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:bg-accent/70 hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
  >
    <Plus className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-90" />
  </button>
));
AddBtn.displayName = "AddBtn";

function AccordionSection({ id, icon, title, badge, isOpen, onToggle, addAction, children }) {
  return (
    <section aria-label={title}>
      <div className="flex items-center gap-1">
        <button
          id={`acc-${id}`}
          type="button"
          aria-expanded={isOpen}
          aria-controls={`acc-panel-${id}`}
          onClick={onToggle}
          className="group relative flex flex-1 items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left transition-colors duration-150 select-none hover:bg-accent/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
        >
          <span className="shrink-0 text-muted-foreground group-hover:text-foreground transition-colors">
            {icon}
          </span>
          <span className="flex-1 text-[13px] font-medium leading-5 text-foreground/85 group-hover:text-foreground transition-colors">
            {title}
          </span>
          {badge > 0 && (
            <span className="flex h-4.5 min-w-[18px] items-center justify-center rounded-full border border-border/80 bg-muted/80 px-1.5 text-[10px] font-medium tabular-nums text-muted-foreground dark:bg-white/[0.06] dark:text-zinc-300">
              {badge}
            </span>
          )}
          <ChevronDown
            className={cls(
              "size-3.5 text-muted-foreground group-hover:text-foreground transition-transform duration-150",
              isOpen ? "rotate-0" : "-rotate-90"
            )}
          />
        </button>
        {addAction && (
          <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
            {addAction}
          </div>
        )}
      </div>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={`acc-panel-${id}`}
            key="panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-0.5 pt-1 pl-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

const NAV_ITEM_BASE =
  "flex w-full items-center gap-2.5 rounded-md border px-2.5 py-1.5 text-left text-[13px] leading-5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

export default function Sidebar({
  open = false,
  onClose = () => { },
  collapsed = false,
  setCollapsed = () => { },
  conversations = [],
  pinned = [],
  recent = [],
  folders = [],
  folderCounts = {},
  selectedId = /** @type {string | null} */ (null),
  onSelect = () => { },
  togglePin = () => { },
  query = "",
  setQuery = () => { },
  searchRef = null,
  createFolder = () => { },
  deleteFolder = () => { },
  renameFolder = () => { },
  createNewChat = () => { },
  templates = [],
  setTemplates = () => { },
  onUseTemplate = () => { },
  sidebarCollapsed = false,
  setSidebarCollapsed = () => { },
  onDeleteConversation = () => { },
  onRenameConversation = () => { },
  user = null,
  onUserUpdate = () => { },
}) {
  void collapsed;
  void setCollapsed;
  void query;
  void setQuery;
  void searchRef;

  const [editingTemplate, setEditingTemplate] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [foldersOpen, setFoldersOpen] = useState(() => loadLS("sb_folders_open", true));
  const [templatesOpen, setTemplatesOpen] = useState(() => loadLS("sb_templates_open", true));
  const [toolsOpen, setToolsOpen] = useState(() => loadLS("sb_tools_open", false));
  const [expandedFolder, setExpandedFolder] = useState(null);
  const [rotatedNewChat, setRotatedNewChat] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  useEffect(() => {
    const t = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(t);
  }, []);

  if (!mounted) {
    return null;
  }

  const toggleFolders = () =>
    setFoldersOpen((v) => {
      const next = !v;
      saveLS("sb_folders_open", next);
      if (next) {
        setTemplatesOpen(false);
        setToolsOpen(false);
        saveLS("sb_templates_open", false);
        saveLS("sb_tools_open", false);
      }
      return next;
    });

  const toggleTemplates = () =>
    setTemplatesOpen((v) => {
      const next = !v;
      saveLS("sb_templates_open", next);
      if (next) {
        setFoldersOpen(false);
        setToolsOpen(false);
        saveLS("sb_folders_open", false);
        saveLS("sb_tools_open", false);
      }
      return next;
    });

  const toggleTools = () =>
    setToolsOpen((v) => {
      const next = !v;
      saveLS("sb_tools_open", next);
      if (next) {
        setFoldersOpen(false);
        setTemplatesOpen(false);
        saveLS("sb_folders_open", false);
        saveLS("sb_templates_open", false);
      }
      return next;
    });

  const getConvsByFolder = (name) => conversations.filter((c) => c.folder === name);
  const handleCreateFolder = (name) => createFolder(name);
  const handleDeleteFolder = (name) => deleteFolder?.(name);
  const handleRenameFolder = (old, next) => renameFolder?.(old, next);

  const handleCreateTemplate = (data) => {
    if (editingTemplate) {
      setTemplates(
        templates.map((t) => (t.id === editingTemplate.id ? { ...data, id: editingTemplate.id } : t))
      );
      setEditingTemplate(null);
    } else {
      setTemplates([...templates, { ...data, id: Date.now().toString() }]);
    }
  };
  const handleEditTemplate = (t) => setEditingTemplate(t);
  const handleRenameTemplate = (id, name) =>
    setTemplates(templates.map((t) => (t.id === id ? { ...t, name } : t)));
  const handleDeleteTemplate = (id) => setTemplates(templates.filter((t) => t.id !== id));
  const handleUseTemplate = (t) => onUseTemplate(t);

  const userName =
    user?.name ||
    user?.full_name ||
    (user?.first_name || user?.last_name
      ? [user.first_name, user.last_name].filter(Boolean).join(" ")
      : "") ||
    user?.username ||
    (user?.email ? user.email.split("@")[0] : "") ||
    (typeof window !== "undefined" && localStorage.getItem("user_name")) ||
    "User";

  const userInitials =
    user?.initials ||
    (userName && userName !== "User" && userName !== "Loading"
      ? userName
        .trim()
        .split(/[\s._-]+/)
        .filter(Boolean)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
      : "U");

  const folderCount = (Array.isArray(folders) ? folders : []).length;
  const templateCount = (Array.isArray(templates) ? templates : []).length;
  const nonPinned = (recent || []).filter((c) => !c.pinned);

  const workspaceItems = [
    { id: "brain", label: "Brain", icon: Brain },
    { id: "workflows", label: "Automation Studio", icon: GitMerge },
    { id: "competitive", label: "Competitive Intel", icon: Globe },
    { id: "memory", label: "Memory Timeline", icon: BookOpen },
    {
      id: "integrations",
      label: "Plugins & Integrations",
      icon: Plug,
      matches: ["integrations", "plugins"],
    },
    { id: "calendar", label: "Calendar", icon: Calendar },
    { id: "tasks", label: "Tasks", icon: CheckSquare },
  ];

  return (
    <>
      {sidebarCollapsed && (
        <CollapsedSidebar
          setSidebarCollapsed={setSidebarCollapsed}
          createNewChat={createNewChat}
          conversations={conversations}
          selectedId={selectedId}
          onSelect={onSelect}
          onUserUpdate={onUserUpdate}
          user={user}
          userInitials={userInitials}
        />
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[1px] md:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mounted && (
          <aside
            key="sidebar"
            data-slot="sidebar"
            data-sidebar="sidebar"
            className={cls(
              "z-50 flex h-full w-[264px] max-w-[85vw] shrink-0 flex-col",
              "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              sidebarCollapsed ? "fixed inset-y-0 left-0 md:hidden" : "fixed inset-y-0 left-0 md:static",
              open ? "translate-x-0" : sidebarCollapsed ? "-translate-x-full" : "-translate-x-full md:translate-x-0"
            )}
          >
            {/* FULL SIDEBAR ADMINCN CARD */}
            <Card className="flex h-full min-h-0 w-full flex-1 flex-col gap-0 rounded-none border-y-0 border-l-0 border-r border-border py-0 shadow-xs md:rounded-xl md:border hover:border-border-strong">
              {/* HEADER */}
              <div
                data-slot="sidebar-header"
                className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-muted/25 dark:bg-white/[0.02] px-3.5 py-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <TriVisionXLogo size="sm" showWordmark animate={false} />
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed(true)}
                    title="Collapse sidebar"
                    aria-label="Collapse sidebar"
                    className="hidden md:inline-flex size-7.5 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:bg-accent/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
                  >
                    <PanelLeftClose className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close sidebar"
                    className="md:hidden inline-flex size-7.5 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:bg-accent/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <PanelLeftClose className="size-4" />
                  </button>
                </div>
              </div>

              {/* PRIMARY QUICK ACTIONS */}
              <div className="flex shrink-0 items-center gap-2 border-b border-border/70 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setRotatedNewChat((prev) => !prev);
                    createNewChat?.();
                  }}
                  className="flex h-8.5 flex-1 items-center justify-between rounded-md border border-border bg-muted/40 dark:bg-white/[0.04] px-3 text-[13px] font-medium text-foreground shadow-2xs transition-colors duration-150 hover:border-border-strong hover:bg-accent active:scale-[0.99] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Plus
                      className={cls(
                        "size-3.5 text-muted-foreground transition-transform duration-300 ease-in-out",
                        rotatedNewChat ? "rotate-90" : "rotate-0"
                      )}
                    />
                    <span>New Chat</span>
                  </span>
                  <PenSquare className="size-3.5 text-muted-foreground" />
                </button>

                <SearchPopover
                  conversations={conversations}
                  onSelect={onSelect}
                  createNewChat={createNewChat}
                >
                  <button
                    type="button"
                    title="Search chats"
                    aria-label="Search conversations"
                    className="inline-flex size-8.5 shrink-0 items-center justify-center rounded-md border border-border bg-muted/35 dark:bg-white/[0.03] text-muted-foreground shadow-2xs transition-colors duration-150 hover:border-border-strong hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
                  >
                    <SearchIcon className="size-3.5" />
                  </button>
                </SearchPopover>
              </div>

              {/* SCROLLABLE SIDEBAR BODY */}
              <nav
                data-slot="sidebar-content"
                className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 py-3 space-y-3 scrollbar-thin"
                aria-label="Sidebar navigation"
              >
                {/* WORKSPACE NAV */}
                <div className="space-y-0.5">
                  <div className="px-2.5 pb-1">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Workspace
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelect("email");
                      onClose?.();
                    }}
                    className={cls(
                      NAV_ITEM_BASE,
                      selectedId === "email"
                        ? "border-border bg-accent/80 font-medium text-foreground shadow-2xs"
                        : "border-transparent font-medium text-muted-foreground hover:bg-accent/55 hover:text-foreground"
                    )}
                  >
                    <Mail className="size-4 shrink-0" />
                    <span>Email</span>
                  </button>

                  <button
                    type="button"
                    aria-expanded={toolsOpen}
                    onClick={toggleTools}
                    className="flex w-full items-center justify-between rounded-md border border-transparent px-2.5 py-1.5 text-left text-[13px] font-medium leading-5 text-muted-foreground transition-colors duration-150 hover:bg-accent/55 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Key className="size-4 shrink-0" />
                      <span>Tools</span>
                    </span>
                    <ChevronDown
                      className={cls(
                        "size-3.5 opacity-70 transition-transform duration-150",
                        toolsOpen ? "rotate-0" : "-rotate-90"
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {toolsOpen && (
                      <motion.div
                        key="tools-dropdown"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: "easeInOut" }}
                        className="ml-4 flex flex-col space-y-0.5 overflow-hidden border-l border-border/80 pl-2 pt-0.5"
                      >
                        {workspaceItems.map((item) => {
                          const Icon = item.icon;
                          const active = item.matches
                            ? item.matches.includes(selectedId)
                            : selectedId === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                onSelect(item.id);
                                onClose?.();
                              }}
                              className={cls(
                                NAV_ITEM_BASE,
                                active
                                  ? "border-border bg-accent/80 font-medium text-foreground shadow-2xs"
                                  : "border-transparent font-medium text-muted-foreground hover:bg-accent/55 hover:text-foreground"
                              )}
                            >
                              <Icon className="size-4 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          aria-expanded={libraryOpen}
                          onClick={() => setLibraryOpen((prev) => !prev)}
                          className="flex w-full items-center justify-between rounded-md border border-transparent px-2.5 py-1.5 text-left text-[13px] font-medium leading-5 text-muted-foreground transition-colors duration-150 hover:bg-accent/55 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <FolderIcon className="size-4 shrink-0" />
                            <span>Library</span>
                          </span>
                          <ChevronDown
                            className={cls(
                              "size-3.5 opacity-70 transition-transform duration-150",
                              libraryOpen ? "rotate-0" : "-rotate-90"
                            )}
                          />
                        </button>

                        <AnimatePresence initial={false}>
                          {libraryOpen && (
                            <motion.div
                              key="library-dropdown"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.18, ease: "easeInOut" }}
                              className="ml-4 flex flex-col space-y-0.5 overflow-hidden border-l border-border/80 pl-2 pt-0.5"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  onSelect("docs");
                                  onClose?.();
                                }}
                                className={cls(
                                  NAV_ITEM_BASE,
                                  selectedId === "docs"
                                    ? "border-border bg-accent/80 font-medium text-foreground shadow-2xs"
                                    : "border-transparent font-medium text-muted-foreground hover:bg-accent/55 hover:text-foreground"
                                )}
                              >
                                <ImageIcon className="size-4 shrink-0" />
                                <span>Gallery</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelect("notes");
                                  onClose?.();
                                }}
                                className={cls(
                                  NAV_ITEM_BASE,
                                  selectedId === "notes"
                                    ? "border-border bg-accent/80 font-medium text-foreground shadow-2xs"
                                    : "border-transparent font-medium text-muted-foreground hover:bg-accent/55 hover:text-foreground"
                                )}
                              >
                                <FileText className="size-4 shrink-0" />
                                <span>Notes</span>
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* TEMPLATES & FOLDERS INSET SECTION */}
                <div className="space-y-1 border-y border-border/70 bg-muted/20 dark:bg-white/[0.02] -mx-2.5 px-2.5 py-2.5">
                  <AccordionSection
                    id="templates"
                    icon={<FileText className="size-3.5" />}
                    title="Templates"
                    badge={templateCount}
                    isOpen={templatesOpen}
                    onToggle={toggleTemplates}
                    addAction={
                      <TemplatePopover
                        onCreateTemplate={handleCreateTemplate}
                        editingTemplate={editingTemplate}
                        onClearEditing={() => setEditingTemplate(null)}
                      >
                        <AddBtn title="New template" />
                      </TemplatePopover>
                    }
                  >
                    {(Array.isArray(templates) ? templates : []).map((t) => (
                      <TemplateRow
                        key={t.id}
                        template={t}
                        onUseTemplate={handleUseTemplate}
                        onEditTemplate={handleEditTemplate}
                        onRenameTemplate={handleRenameTemplate}
                        onDeleteTemplate={handleDeleteTemplate}
                      />
                    ))}
                    {templateCount === 0 && (
                      <p className="py-2 pl-3 text-[12px] text-muted-foreground">No templates yet</p>
                    )}
                  </AccordionSection>

                  <div className="mx-2 h-px bg-border/60" />

                  <AccordionSection
                    id="folders"
                    icon={<FolderIcon className="size-3.5" />}
                    title="Folders"
                    badge={folderCount}
                    isOpen={foldersOpen}
                    onToggle={toggleFolders}
                    addAction={
                      <FolderPopover onCreateFolder={handleCreateFolder}>
                        <AddBtn title="New folder" />
                      </FolderPopover>
                    }
                  >
                    {(Array.isArray(folders) ? folders : []).map((f) => (
                      <FolderRow
                        key={f.id}
                        name={f.name}
                        count={folderCounts[f.name] || 0}
                        conversations={getConvsByFolder(f.name)}
                        selectedId={selectedId}
                        onSelect={onSelect}
                        togglePin={togglePin}
                        onDeleteFolder={handleDeleteFolder}
                        onRenameFolder={handleRenameFolder}
                        onDeleteConversation={onDeleteConversation}
                        onRenameConversation={onRenameConversation}
                        isExpanded={expandedFolder === f.id}
                        onToggle={() => setExpandedFolder((prev) => (prev === f.id ? null : f.id))}
                      />
                    ))}
                    {folderCount === 0 && (
                      <p className="py-2 pl-3 text-[12px] text-muted-foreground">No folders yet</p>
                    )}
                  </AccordionSection>
                </div>

                {/* RECENT THREADS */}
                <div className="space-y-1">
                  <div className="px-2.5 pb-0.5">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Recent
                    </span>
                  </div>

                  {pinned &&
                    pinned.length > 0 &&
                    pinned.map((c) => (
                      <ConversationRow
                        key={c.id}
                        data={c}
                        active={c.id === selectedId}
                        onSelect={() => onSelect(c.id)}
                        onTogglePin={() => togglePin(c.id)}
                        onDelete={() => onDeleteConversation(c.id)}
                        onRename={onRenameConversation}
                      />
                    ))}

                  {nonPinned &&
                    nonPinned.length > 0 &&
                    nonPinned.map((c) => (
                      <ConversationRow
                        key={c.id}
                        data={c}
                        active={c.id === selectedId}
                        onSelect={() => onSelect(c.id)}
                        onTogglePin={() => togglePin(c.id)}
                        onDelete={() => onDeleteConversation(c.id)}
                        onRename={onRenameConversation}
                      />
                    ))}

                  {(!recent || recent.length === 0) && (!pinned || pinned.length === 0) && (
                    <div className="mt-2 select-none rounded-lg border border-dashed border-border px-4 py-7 text-center text-[12px] leading-5 text-muted-foreground">
                      <div className="mb-2.5 flex justify-center opacity-25">
                        <TriVisionXLogo size="md" glow animate={false} />
                      </div>
                      No conversations yet.
                      <br />
                      Start a new chat to begin.
                    </div>
                  )}
                </div>
              </nav>

              {/* CARD FOOTER */}
              <div
                data-slot="sidebar-footer"
                className="flex shrink-0 items-center justify-between gap-2 border-t border-border/70 bg-muted/25 dark:bg-white/[0.02] px-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="relative shrink-0">
                    <div className="flex size-8.5 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold text-foreground select-none overflow-hidden dark:bg-white/[0.08] dark:border-white/15">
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
                    <span className="absolute bottom-0 right-0 size-2.5 rounded-full bg-emerald-500 border-2 border-card" />
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span
                      className="truncate text-[13px] font-medium leading-4 text-foreground"
                      title={userName}
                    >
                      {userName || "User"}
                    </span>
                    <span className="truncate font-mono text-[11px] leading-4 text-muted-foreground">
                      {user?.email || "Workspace"}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <AnimatedThemeToggler
                    title="Toggle Theme"
                    className="inline-flex size-7.5 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:bg-accent/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer [&_svg]:size-4"
                  />
                  <SettingsPopover onUserUpdate={onUserUpdate} onSelect={onSelect}>
                    <button
                      type="button"
                      aria-label="Open settings"
                      title="Account Settings"
                      className="inline-flex size-7.5 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:bg-accent/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
                    >
                      <Settings className="size-4" />
                    </button>
                  </SettingsPopover>
                </div>
              </div>
            </Card>
          </aside>
        )}
      </AnimatePresence>
    </>
  );
}
