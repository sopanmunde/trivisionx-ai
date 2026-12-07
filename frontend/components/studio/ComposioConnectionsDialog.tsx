"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Play,
  Plug,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  connectComposioApp,
  disconnectComposioApp,
  executeComposioActionTest,
  fetchComposioCatalog,
} from "@/lib/workflow-studio-api";
import { cn } from "@/lib/utils";
import type { ComposioCatalogResponse, ComposioExecuteResult } from "./types";

interface ComposioConnectionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnectionsChanged?: (connectedCount: number) => void;
}

export function ComposioConnectionsDialog({
  open,
  onOpenChange,
  onConnectionsChanged,
}: ComposioConnectionsDialogProps) {
  const [catalog, setCatalog] = useState<ComposioCatalogResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [connectingApp, setConnectingApp] = useState<string | null>(null);
  const [customAppSlug, setCustomAppSlug] = useState("");
  const [authLinkUrl, setAuthLinkUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedActionSlug, setSelectedActionSlug] = useState("GMAIL_FETCH_EMAILS");
  const [argsJson, setArgsJson] = useState('{\n  "query": "is:unread",\n  "max_results": 5\n}');
  const [dryRun, setDryRun] = useState(true);
  const [confirmSensitive, setConfirmSensitive] = useState(false);
  const [runningAction, setRunningAction] = useState(false);
  const [runResult, setRunResult] = useState<ComposioExecuteResult | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchComposioCatalog();
      setCatalog(data);
      onConnectionsChanged?.(data.connected_count);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load Composio apps catalog"
      );
    } finally {
      setLoading(false);
    }
  }, [onConnectionsChanged]);

  useEffect(() => {
    if (open) {
      void loadCatalog();
    }
  }, [open, loadCatalog]);

  const selectedAction = useMemo(
    () => catalog?.actions.find((a) => a.slug === selectedActionSlug) || catalog?.actions[0] || null,
    [catalog, selectedActionSlug]
  );

  const handleSelectAction = (slug: string) => {
    setSelectedActionSlug(slug);
    setRunResult(null);
    const match = catalog?.actions.find((a) => a.slug === slug);
    if (match?.default_arguments) {
      setArgsJson(JSON.stringify(match.default_arguments, null, 2));
    } else {
      setArgsJson("{}");
    }
  };

  const handleConnect = async (appSlug: string) => {
    const clean = appSlug.trim().toLowerCase();
    if (!clean) return;
    setConnectingApp(clean);
    setErrorMsg(null);
    setAuthLinkUrl(null);
    try {
      const res = await connectComposioApp({ app_slug: clean });
      if (res.redirect_url) {
        setAuthLinkUrl(res.redirect_url);
        if (typeof window !== "undefined") {
          window.open(res.redirect_url, "_blank", "noopener,noreferrer");
        }
      }
      await loadCatalog();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : `Failed to connect ${clean}`
      );
    } finally {
      setConnectingApp(null);
    }
  };

  const handleDisconnect = async (connectionId: string) => {
    setErrorMsg(null);
    try {
      await disconnectComposioApp(connectionId);
      await loadCatalog();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to disconnect app");
    }
  };

  const handleRunTestAction = async () => {
    if (!selectedAction) return;
    setErrorMsg(null);
    setRunResult(null);
    let parsedArgs: Record<string, unknown> = {};
    try {
      const raw = JSON.parse(argsJson || "{}");
      parsedArgs = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch {
      setErrorMsg("Action arguments must be valid JSON object.");
      return;
    }

    setRunningAction(true);
    try {
      const res = await executeComposioActionTest({
        app_slug: selectedAction.app,
        action_slug: selectedAction.slug,
        arguments: parsedArgs,
        connected_account_id: selectedAction.connected_account_id || undefined,
        dry_run: dryRun,
        confirm_sensitive: confirmSensitive,
      });
      setRunResult(res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to execute Composio action"
      );
    } finally {
      setRunningAction(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[86vh] flex-col gap-3 overflow-hidden rounded-2xl border border-border/90 bg-card/95 p-5 shadow-2xl sm:max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <DialogTitle className="flex items-center gap-2 text-sm">
              <Plug className="size-4 text-emerald-500" />
              <span>Composio Connected Apps &amp; Action Catalog</span>
            </DialogTitle>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => void loadCatalog()}
              disabled={loading}
              className="gap-1 rounded-lg text-[11px]"
            >
              <RefreshCw className={cn("size-3", loading && "animate-spin")} />
              <span>Sync</span>
            </Button>
          </div>
          <DialogDescription className="text-xs">
            OAuth credentials stay encrypted inside Composio under your user entity.
            {catalog ? ` Connected apps: ${catalog.connected_count}` : ""}
          </DialogDescription>
        </DialogHeader>

        {catalog && !catalog.composio_configured && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <div>
              <span className="font-medium">COMPOSIO_API_KEY not configured on server.</span>{" "}
              Dry-run planning &amp; catalog browsing are active; add{" "}
              <code className="font-mono">COMPOSIO_API_KEY</code> to{" "}
              <code className="font-mono">backend/.env</code> to enable live OAuth links and tool execution.
            </div>
          </div>
        )}

        {authLinkUrl && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs">
            <span>OAuth session ready. Complete authorization, then click Sync.</span>
            <a
              href={authLinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-emerald-600 underline dark:text-emerald-400"
            >
              <span>Open OAuth</span>
              <ExternalLink className="size-3" />
            </a>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {errorMsg}
          </div>
        )}

        <Tabs defaultValue="apps" className="flex min-h-0 flex-1 flex-col">
          <TabsList className="grid w-full grid-cols-2 rounded-xl">
            <TabsTrigger value="apps" className="rounded-lg text-xs">
              Connected Apps (OAuth)
            </TabsTrigger>
            <TabsTrigger value="catalog" className="rounded-lg text-xs">
              Action Catalog &amp; Test Runner
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="apps"
            className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1"
          >
            {loading && !catalog ? (
              <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                <Loader2 className="mr-2 size-4 animate-spin" />
                Loading Composio connectors...
              </div>
            ) : (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(catalog?.apps || []).map((app) => (
                    <div
                      key={app.slug}
                      className={cn(
                        "flex flex-col justify-between gap-2 rounded-xl border p-3 text-xs",
                        app.connected
                          ? "border-emerald-500/45 bg-emerald-500/5"
                          : "border-border/80 bg-background/60"
                      )}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{app.name}</span>
                          <Badge
                            variant={app.connected ? "default" : "outline"}
                            className="h-5 gap-1 rounded-full text-[10px]"
                          >
                            {app.connected && <CheckCircle2 className="size-3" />}
                            <span>{app.connected ? "Active" : "Disconnected"}</span>
                          </Badge>
                        </div>
                        <p className="line-clamp-2 text-[11px] text-muted-foreground">
                          {app.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {app.actions.length} actions
                        </span>
                        {app.connected && app.connected_account_id ? (
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            onClick={() =>
                              void handleDisconnect(app.connected_account_id!)
                            }
                            className="h-7 gap-1 rounded-lg text-[11px] text-destructive"
                          >
                            <Trash2 className="size-3" />
                            <span>Disconnect</span>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            disabled={connectingApp === app.slug}
                            onClick={() => void handleConnect(app.slug)}
                            className="h-7 gap-1 rounded-lg text-[11px]"
                          >
                            {connectingApp === app.slug ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              <Plug className="size-3" />
                            )}
                            <span>Connect App</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/20 p-2.5">
                  <Input
                    value={customAppSlug}
                    onChange={(e) => setCustomAppSlug(e.target.value)}
                    placeholder="Connect any other Composio app slug (e.g. linear, hubspot, sheets)..."
                    className="h-8 flex-1 rounded-lg text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={!customAppSlug.trim() || Boolean(connectingApp)}
                    onClick={() => void handleConnect(customAppSlug)}
                    className="h-8 rounded-lg text-xs"
                  >
                    Connect Custom
                  </Button>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent
            value="catalog"
            className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1"
          >
            <div className="grid gap-3 md:grid-cols-2">
              <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-xl border border-border/80 p-2">
                {(catalog?.actions || []).map((act) => (
                  <button
                    key={act.slug}
                    type="button"
                    onClick={() => handleSelectAction(act.slug)}
                    className={cn(
                      "flex w-full flex-col gap-0.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors",
                      selectedAction?.slug === act.slug
                        ? "border-emerald-500/60 bg-emerald-500/10"
                        : "border-transparent hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate font-mono text-[11px] font-semibold">
                        {act.slug}
                      </span>
                      <div className="flex items-center gap-1">
                        {act.requires_approval && (
                          <ShieldAlert className="size-3 text-amber-500" />
                        )}
                        <Badge variant="outline" className="text-[9.5px]">
                          {act.app}
                        </Badge>
                      </div>
                    </div>
                    <span className="line-clamp-1 text-[11px] text-muted-foreground">
                      {act.description}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/50 p-3 text-xs">
                {selectedAction ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold">
                        {selectedAction.slug}
                      </span>
                      <Badge
                        variant={selectedAction.requires_approval ? "secondary" : "outline"}
                        className="text-[10px]"
                      >
                        {selectedAction.risk_level}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Arguments (JSON)</Label>
                      <Textarea
                        rows={5}
                        value={argsJson}
                        onChange={(e) => setArgsJson(e.target.value)}
                        className="font-mono text-[11px]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-muted-foreground">
                        Dry-Run Mode (safe preview)
                      </span>
                      <Switch checked={dryRun} onCheckedChange={setDryRun} />
                    </div>
                    {!dryRun && selectedAction.requires_approval && (
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5">
                        <span className="text-[11px]">
                          Confirm sensitive external action
                        </span>
                        <Switch
                          checked={confirmSensitive}
                          onCheckedChange={setConfirmSensitive}
                        />
                      </div>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      disabled={runningAction}
                      onClick={() => void handleRunTestAction()}
                      className="w-full gap-1.5 rounded-xl text-xs"
                    >
                      {runningAction ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Play className="size-3.5" />
                      )}
                      <span>{dryRun ? "Simulate Action" : "Run Live Action"}</span>
                    </Button>
                    {runResult && (
                      <pre className="max-h-36 overflow-auto rounded-lg border border-border bg-card p-2 font-mono text-[10.5px]">
                        {JSON.stringify(runResult, null, 2)}
                      </pre>
                    )}
                  </>
                ) : (
                  <p className="text-muted-foreground">Select an action to inspect or test.</p>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
