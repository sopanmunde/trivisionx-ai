import { useState, useEffect, useRef } from "react";
import { cls } from "./utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import { Copy, Check, Volume2, VolumeX, ChevronDown, X, ShieldCheck, Square } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";

function extractNodeText(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join("");
  if (node && typeof node === "object" && node.props) {
    return extractNodeText(node.props.children);
  }
  return "";
}

function isSafeUrl(url) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function CodeBlock({ children, className, ...props }) {
  const [copied, setCopied] = useState(false);
  const code = extractNodeText(children);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { }
  };

  return (
    <div className="group/code relative my-4 overflow-hidden rounded-lg border border-zinc-200/50 bg-zinc-950 shadow-sm dark:border-zinc-800/50">
      {/* Language tag + Copy button */}
      <div className="flex items-center justify-between border-b border-zinc-800/40 bg-zinc-900 px-4 py-1.5">
        <span className="text-[11px] font-mono font-medium text-zinc-400">
          {className?.replace("language-", "") || "code"}
        </span>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-foreground" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" /> Copy code
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 sm:p-4 text-[12.5px] sm:text-[13.5px] leading-relaxed scrollbar-thin">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  );
}

export default function Message({
  role,
  content,
  sources,
  quality_score,
  agent_steps,
  source_heatmap,
  onOpenAuditLogs,
  isStreaming = false,
  thinkingDurationMs = null,
  onStopStreaming = null,
  children,
}) {
  const isUser = role === "user";
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioInstance, setAudioInstance] = useState(null);
  const audioUrlRef = useRef(null);
  const [showSteps, setShowSteps] = useState(false);

  const cleanupAudio = () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (audioInstance) {
        audioInstance.pause();
      }
      cleanupAudio();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [audioInstance]);

  const handleSpeak = async () => {
    if (isSpeaking) {
      if (audioInstance) {
        audioInstance.pause();
        setAudioInstance(null);
      }
      cleanupAudio();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(true);

    try {
      const token = localStorage.getItem("token");
      const url = `${API_BASE_URL}/audio/tts?text=${encodeURIComponent(content)}`;

      const testRes = await fetch(url, {
        headers: token && token !== "demo_guest_token" ? { Authorization: `Bearer ${token}` } : {}
      });

      if (!testRes.ok) {
        throw new Error("tts_disabled_or_failed");
      }

      const audioBlob = await testRes.blob();
      cleanupAudio();
      const audioUrl = URL.createObjectURL(audioBlob);
      audioUrlRef.current = audioUrl;
      const audio = new Audio(audioUrl);
      setAudioInstance(audio);

      audio.onended = () => {
        setIsSpeaking(false);
        setAudioInstance(null);
        cleanupAudio();
      };

      audio.onerror = () => {
        setIsSpeaking(false);
        setAudioInstance(null);
        cleanupAudio();
      };

      await audio.play();

    } catch (err) {
      if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        setIsSpeaking(false);
        return;
      }
      window.speechSynthesis.cancel();

      const cleanText = String(content || "")
        .replace(/\[\d+\]/g, "")
        .replace(/[*_`#]/g, "")
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.onend = () => {
        setIsSpeaking(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
      };

      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div
      className={cls(
        "flex gap-2.5 sm:gap-4 px-1 sm:px-2 w-full",
        isUser ? "justify-end" : "justify-start",
      )}
    >
      {/* AI avatar */}
      {!isUser && (
        <div
          className={cls(
            "mt-1 flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border shadow-sm transition-all duration-200",
            isStreaming
              ? "border-emerald-500/45 bg-card shadow-[0_0_18px_-5px_rgba(16,185,129,0.5)]"
              : "border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900",
          )}
        >
          <svg
            className={cls(
              "w-[50%] h-[50%] transition-colors",
              isStreaming
                ? "text-emerald-500"
                : "text-zinc-700 dark:text-zinc-300",
            )}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="3" x2="12" y2="21" />
            <path d="M5 7 C5 3 19 3 19 7" />
            <line x1="5" y1="7" x2="5" y2="13" />
            <line x1="19" y1="7" x2="19" y2="13" />
            <line x1="8" y1="21" x2="16" y2="21" />
          </svg>
        </div>
      )}

      <div
        className={cls(
          "text-[14px] sm:text-[15px] leading-relaxed max-w-[92%] sm:max-w-[85%] md:max-w-[78%] transition-all duration-200",
          isUser
            ? "rounded-xl bg-muted px-3.5 sm:px-4 py-2 sm:py-2.5 text-foreground select-text"
            : isStreaming
              ? "relative overflow-hidden rounded-2xl border border-emerald-500/35 bg-card px-3.5 sm:px-4 py-3 sm:py-3.5 text-card-foreground shadow-[0_0_28px_-10px_rgba(16,185,129,0.28)] w-full"
              : "rounded-xl border border-border bg-card px-3.5 sm:px-4 py-3 sm:py-3.5 text-card-foreground shadow-xs w-full"
        )}
      >
        {content !== undefined ? (
          isUser ? (
            <span className="whitespace-pre-wrap break-words">{typeof content === 'string' ? content : JSON.stringify(content)}</span>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none break-words prose-p:my-2.5 prose-p:leading-relaxed prose-headings:font-semibold prose-headings:tracking-tight prose-li:my-1 prose-code:rounded-md prose-code:bg-zinc-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:text-zinc-800 prose-code:font-mono prose-code:text-[12px] dark:prose-code:bg-zinc-800 dark:prose-code:text-zinc-200 prose-pre:my-0 prose-pre:p-0 prose-pre:bg-transparent prose-pre:shadow-none prose-blockquote:border-l-zinc-300 dark:prose-blockquote:border-l-zinc-600 prose-blockquote:text-zinc-500 dark:prose-blockquote:text-zinc-400 prose-table:text-[13px]">
              {/* Compact Supervising Header Pill while generating or right after */}
              {isStreaming && (agent_steps?.length > 0 || thinkingDurationMs !== null) && (
                <div className="not-prose mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/40 px-2.5 py-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setShowSteps(!showSteps)}
                    className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>
                      Supervised
                      {thinkingDurationMs !== null
                        ? ` · ${(thinkingDurationMs / 1000).toFixed(2)}s`
                        : ""}
                    </span>
                    {agent_steps?.length > 0 && (
                      <>
                        <span className="text-muted-foreground/70">
                          ({agent_steps.length} step{agent_steps.length !== 1 ? "s" : ""})
                        </span>
                        <ChevronDown
                          className={cls(
                            "h-3 w-3 transition-transform duration-200",
                            showSteps && "rotate-180",
                          )}
                        />
                      </>
                    )}
                  </button>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Live
                  </span>
                </div>
              )}

              {isStreaming && showSteps && agent_steps && agent_steps.length > 0 && (
                <div className="not-prose mb-3 space-y-1.5 rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-[11.5px]">
                  {agent_steps.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">✓</span>
                      <span className="font-medium text-foreground/90">{step.node}</span>
                      {step.output && (
                        <span className="text-muted-foreground truncate">— {step.output}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                  pre: ({ children }) => <>{children}</>,
                  code: ({ node, className, children, ...props }) => {
                    const isBlock = node?.position && className?.startsWith("language-") ||
                      (node?.parent?.tagName === "pre") ||
                      (typeof children === "string" && children.includes("\n"));

                    if (isBlock || className) {
                      return (
                        <CodeBlock className={className} {...props}>
                          {children}
                        </CodeBlock>
                      );
                    }

                    return (
                      <code
                        className={cls(
                          "rounded-md bg-zinc-100 px-1.2 py-0.4 font-mono text-[12px] dark:bg-zinc-800",
                          className,
                        )}
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  },
                }}
              >
                {typeof content === 'string' ? content : JSON.stringify(content, null, 2)}
              </ReactMarkdown>

              {/* Defer heavy metadata, pathway & audit bars until streaming completes */}
              {!isStreaming ? (
                <>
              {/* Citations Panel */}
              {sources && sources.length > 0 && (
                <div className="mt-4 border-t border-zinc-200/50 dark:border-zinc-800/50 pt-3">
                  <h4 className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 mb-2 uppercase tracking-wider">
                    Citations
                  </h4>
                  <ul className="space-y-1.5 list-none pl-0">
                    {sources.map((src, i) => {
                      const isObj = typeof src === "object" && src !== null;
                      const url = isObj ? src.url : null;
                      const sourceText = typeof src === "string" ? src : (src.source || src.filename || src.title || "Unknown Source");
                      const page = isObj ? src.page : null;
                      const confidence = isObj ? (src.confidence ?? src.score) : null;
                      const confPercent = confidence != null ? Math.round(confidence > 1 ? confidence : confidence * 100) : null;
                      const confColorClass = (confPercent ?? 0) >= 80
                        ? "text-foreground bg-accent border-border font-bold"
                        : (confPercent ?? 0) >= 55
                          ? "text-muted-foreground bg-muted border-border"
                          : "text-muted-foreground/80 bg-muted/40 border-border";
                      return (
                        <li
                          key={i}
                          className="text-[12px] text-muted-foreground bg-muted/40 px-2.5 py-1.5 rounded-md border border-border flex items-center gap-2"
                        >
                          <span className="shrink-0 w-4 h-4 rounded bg-muted flex items-center justify-center text-[10px] font-bold text-foreground">
                            {i + 1}
                          </span>
                          <span className="break-all flex-1 min-w-0">
                            {isSafeUrl(url) ? (
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline transition-colors font-medium"
                              >
                                {sourceText}
                              </a>
                            ) : (
                              sourceText
                            )}{" "}
                            {page && page !== "N/A" ? `(Page ${page})` : ""}
                          </span>
                          {confPercent !== null && (
                            <span className={cls("shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border leading-none ml-2", confColorClass)}>
                              {confPercent}% Match
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Source Heatmap Panel */}
              {role === "assistant" && source_heatmap && source_heatmap.length > 0 && (
                <div className="mt-4 border-t border-zinc-200/50 dark:border-zinc-800/50 pt-3">
                  <h4 className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 mb-2 uppercase tracking-wider">
                    Source Impact Heatmap
                  </h4>
                  <div className="space-y-2">
                    {source_heatmap.map((item, idx) => {
                      const total = source_heatmap.reduce((sum, h) => sum + h.count, 0);
                      const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
                      return (
                        <div key={idx} className="flex flex-col gap-1">
                          <div className="flex justify-between text-[11.5px] font-medium">
                            <span className="text-zinc-750 dark:text-zinc-350 truncate max-w-[70%]" title={item.source}>
                              {item.source}
                            </span>
                            <span className="text-zinc-500 dark:text-zinc-400 shrink-0 font-semibold text-[11px]">
                              {item.count} hit{item.count !== 1 ? 's' : ''} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quality Score Panel */}
              {role === "assistant" && typeof content === "string" && quality_score && (
                <div className="mt-4 border-t border-zinc-200/50 dark:border-zinc-800/50 pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      Research Quality
                    </h4>
                    <span className={cls(
                      "text-[9px] font-semibold px-1.5 py-0.5 rounded border",
                      quality_score.overall >= 80
                        ? "bg-primary/10 text-foreground border-border"
                        : quality_score.overall >= 60
                          ? "bg-muted text-foreground border-border"
                          : "bg-muted/50 text-muted-foreground border-border"
                    )}>
                      {quality_score.overall >= 80 ? "High Reliability" :
                        quality_score.overall >= 60 ? "Medium Reliability" : "Low Reliability"}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                    {/* Coverage */}
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Coverage</span>
                        <span className="font-semibold text-foreground">{quality_score.coverage}%</span>
                      </div>
                      <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${quality_score.coverage}%` }} />
                      </div>
                    </div>
                    {/* Confidence */}
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Confidence</span>
                        <span className="font-semibold text-foreground">{quality_score.confidence}%</span>
                      </div>
                      <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary/80 rounded-full" style={{ width: `${quality_score.confidence}%` }} />
                      </div>
                    </div>
                    {/* Completeness */}
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Completeness</span>
                        <span className="font-semibold text-foreground">{quality_score.completeness}%</span>
                      </div>
                      <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary/60 rounded-full" style={{ width: `${quality_score.completeness}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Agent Execution Pathway Panel */}
              {role === "assistant" && agent_steps && agent_steps.length > 0 && (
                <div className="mt-4 border-t border-zinc-200/50 dark:border-zinc-800/50 pt-3">
                  <button
                    onClick={() => setShowSteps(!showSteps)}
                    className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 uppercase tracking-wider transition-colors cursor-pointer select-none"
                  >
                    <span>Agent execution pathway</span>
                    <span className="text-[10px] text-zinc-400 font-normal">({agent_steps.length} step{agent_steps.length !== 1 ? 's' : ''})</span>
                    <ChevronDown className={cls("h-3.5 w-3.5 transition-transform duration-250 text-zinc-400", showSteps && "rotate-180")} />
                  </button>

                  {showSteps && (
                    <div className="mt-3.5 pl-2.5 border-l border-zinc-200 dark:border-zinc-850 space-y-4">
                      {agent_steps.map((step, idx) => {
                        const nodeConfig = {
                          supervisor: { title: "Supervisor Agent", desc: "Analyzing user query and routing to the optimal agent pipeline." },
                          voice_preprocessor: { title: "Voice Preprocessing", desc: "Transcribing and optimizing voice audio input." },
                          planner: { title: "Research Planner", desc: "Analyzing user query, routing, and creating research task list." },
                          memory_retriever: { title: "Memory Recall", desc: "Searching conversation history and persistent memories." },
                          vision_extractor: { title: "Vision Document Parsing", desc: "Extracting tables, OCR text, and charts from file." },
                          retriever: { title: "Document Semantics Retriever", desc: "Querying vector database to extract factual contexts." },
                          web_researcher: { title: "Web Query Analyst", desc: "Performing live search over the internet for fresh data." },
                          citation: { title: "Citation Validator", desc: "Filtering duplication and grading source relevancies." },
                          summarizer: { title: "Synthesis Architect", desc: "Compiling research details and draft answers." },
                          reporter: { title: "Final Report Publisher", desc: "Constructing final report markdown structure." },
                          code_generation: { title: "Code Generator", desc: "Creating solution structure and code files." },
                          code_review: { title: "Code Reviewer", desc: "Scanning code for potential bugs and inefficiencies." },
                          testing: { title: "Testing Suite", desc: "Running test cases over implementation." },
                          data_analysis: { title: "Data Analyst", desc: "Aggregating and analyzing numerical data datasets." },
                        };
                        const config = nodeConfig[step.node] || { title: step.node, desc: "Executing agent tasks." };
                        const isCompleted = step.status === "completed";
                        const isRunning = step.status === "running";
                        const isFailed = step.status === "failed";

                        return (
                          <div key={idx} className="relative flex items-start gap-3">
                            <div className={cls("mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border text-[9px] font-bold",
                              isCompleted ? "border-border bg-primary text-primary-foreground" :
                                isRunning ? "border-border bg-muted text-foreground" :
                                  "border-destructive/40 bg-destructive/10 text-destructive"
                            )}>
                              {isCompleted ? "✓" : isRunning ? "●" : "✗"}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 justify-between">
                                <span className="text-[12px] font-semibold text-zinc-800 dark:text-zinc-200 leading-none">
                                  {config.title}
                                </span>
                              </div>
                              <p className="mt-1.5 text-[12px] text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium font-mono">
                                {step.output || config.desc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-foreground bg-muted px-2 py-0.5 rounded border border-border">
                    <ShieldCheck className="h-3 w-3 text-primary" /> Explainable AI Audited
                  </span>
                  {thinkingDurationMs !== null && (
                    <span className="font-mono text-[10px] text-muted-foreground">
                      Supervised in {(thinkingDurationMs / 1000).toFixed(2)}s
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSpeak}
                    className="inline-flex items-center justify-center h-6 w-6 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title={isSpeaking ? "Stop speaking" : "Speak response"}
                  >
                    {isSpeaking ? (
                      <VolumeX className="h-3.5 w-3.5 text-destructive" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
                </>
              ) : (
                <>
                  <div className="not-prose mt-3 flex items-center justify-between border-t border-border/50 pt-2.5 text-[11px]">
                    <span className="inline-flex items-center gap-2 font-medium text-emerald-600 dark:text-emerald-400">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                      </span>
                      Generating answer...
                    </span>
                    {onStopStreaming && (
                      <button
                        type="button"
                        onClick={onStopStreaming}
                        aria-label="Stop generation"
                        className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                      >
                        <Square className="h-2.5 w-2.5 fill-current" />
                        Stop
                      </button>
                    )}
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] animate-pulse bg-gradient-to-r from-transparent via-emerald-500/75 to-transparent"
                  />
                </>
              )}
            </div>
          )
        ) : (
          children
        )}
      </div>
    </div>
  );
}
