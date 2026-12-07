import {
  Bell,
  Calendar,
  CheckSquare,
  Clock,
  FileText,
  GitBranch,
  Globe,
  ListTree,
  Mail,
  Plug,
  Repeat,
  StickyNote,
  Webhook,
  Zap,
} from "lucide-react";

/**
 * High-craft SVG brand & structural node icons inspired directly by modern n8n canvases.
 */
export function StudioNodeBrandIcon({
  nodeType,
  app,
  className = "size-7",
}: {
  nodeType: string;
  app?: string;
  className?: string;
}) {
  if (nodeType === "composio_action") {
    const cleanApp = (app || "").toLowerCase();
    if (cleanApp === "slack") return <StudioNodeBrandIcon nodeType="slack_webhook" className={className} />;
    if (cleanApp === "notion") return <StudioNodeBrandIcon nodeType="notion_create_page" className={className} />;
    if (cleanApp === "github") return <StudioNodeBrandIcon nodeType="github_event" className={className} />;
    if (cleanApp === "jira") return <StudioNodeBrandIcon nodeType="jira_create_issue" className={className} />;
    if (cleanApp === "gmail") return <Mail className={`${className} text-rose-500`} />;
    return <Plug className={`${className} text-emerald-500`} />;
  }
  // 1. Minimalist n8n-style AI Agent Robot Head
  if (nodeType.startsWith("ai_agent_")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M12 3v3" />
        <circle cx="12" cy="2.5" r="1" fill="currentColor" />
        <rect x="4" y="6" width="16" height="11" rx="5" />
        <circle cx="9.2" cy="11.2" r="1.15" fill="currentColor" stroke="none" />
        <circle cx="14.8" cy="11.2" r="1.15" fill="currentColor" stroke="none" />
        <path d="M9.5 14.2h5" />
        <path d="M6.5 21a6.5 6.5 0 0 1 11 0" />
      </svg>
    );
  }

  // 2. Anthropic Claude ("A\")
  if (nodeType === "llm_model_anthropic") {
    return (
      <svg viewBox="0 0 24 24" fill="#D97757" className={className}>
        <path d="M13.9 5h-2.3l4.6 14h2.3L13.9 5Zm-4.9 0L4.4 19h2.3l1.1-3.4h4.4l.8 2.4h2.2L10.3 5H9Zm-.4 8.5 1.5-4.8 1.6 4.8H8.6Z" />
      </svg>
    );
  }

  // 3. Google Gemini (Official 4-point gradient star)
  if (nodeType === "llm_model_google") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className}>
        <defs>
          <linearGradient id="studioGeminiGrad" x1="2.5" y1="2.5" x2="21.5" y2="21.5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4285F4" />
            <stop offset="52%" stopColor="#9B72CB" />
            <stop offset="100%" stopColor="#D96570" />
          </linearGradient>
        </defs>
        <path
          d="M12 2.5C12.7 7.6 16.4 11.3 21.5 12C16.4 12.7 12.7 16.4 12 21.5C11.3 16.4 7.6 12.7 2.5 12C7.6 11.3 11.3 7.6 12 2.5Z"
          fill="url(#studioGeminiGrad)"
        />
      </svg>
    );
  }

  // 4. OpenAI (Hexagonal Interlocked Knot)
  if (nodeType === "llm_model_openai") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M12 3.2 16.6 5.9v5.4L12 14l-4.6-2.7V5.9L12 3.2Z" />
        <path d="M7.4 8.6 12 11.3l4.6-2.7" />
        <path d="M7.4 15.4 12 12.7l4.6 2.7" />
        <path d="M12 14v6.8" />
        <circle cx="12" cy="12" r="8.8" strokeOpacity="0.45" />
      </svg>
    );
  }

  // 5. Groq / Ollama
  if (nodeType === "llm_model_groq") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#FB7185" strokeWidth="1.8" className={className}>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l3 2" strokeLinecap="round" />
      </svg>
    );
  }
  if (nodeType === "llm_model_ollama") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
        <circle cx="12" cy="13" r="6" />
        <path d="M9.5 7.5 8.5 4.5M14.5 7.5l1-3" strokeLinecap="round" />
        <circle cx="10.2" cy="12.5" r="0.9" fill="currentColor" />
        <circle cx="13.8" cy="12.5" r="0.9" fill="currentColor" />
      </svg>
    );
  }

  // 6. Slack 4-Color Pinwheel Logo (exact match for all 4 images)
  if (nodeType === "slack_webhook" || nodeType === "teams_webhook") {
    if (nodeType === "teams_webhook") {
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="3" y="6" width="13" height="12" rx="2.5" fill="#6366F1" />
          <path d="M7.5 9.5h4M9.5 9.5v5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="18.5" cy="9" r="2.2" fill="#818CF8" />
          <path d="M16 13.5h4a1.5 1.5 0 0 1 1.5 1.5v2a2 2 0 0 1-2 2h-3.5" fill="#4F46E5" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className}>
        <path d="M6 15a2 2 0 1 1-2-2h2v2Zm1 0a2 2 0 0 1 4 0v5a2 2 0 0 1-4 0v-5Z" fill="#E01E5A" />
        <path d="M9 6a2 2 0 1 1 2-2v2H9Zm0 1a2 2 0 0 1 0 4H4a2 2 0 0 1 0-4h5Z" fill="#36C5F0" />
        <path d="M18 9a2 2 0 1 1 2 2h-2V9Zm-1 0a2 2 0 0 1-4 0V4a2 2 0 0 1 4 0v5Z" fill="#2EB67D" />
        <path d="M15 18a2 2 0 1 1-2 2v-2h2Zm0-1a2 2 0 0 1 0-4h5a2 2 0 0 1 0 4h-5Z" fill="#ECB22E" />
      </svg>
    );
  }

  // 7. Notion 3D Cube Mark (exact match for images 1, 2, 3)
  if (nodeType === "notion_create_page" || nodeType === "confluence_publish") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className={className}>
        <path d="M4.5 6.5 14 4.2l5.5 2.3v11l-9.5 2.3-5.5-2.3v-11Z" />
        <path d="M4.5 6.5 10 8.8l9.5-2.3" />
        <path d="M10 8.8v11" />
        <path d="M12.5 11.2v5.4l3-4.6v4.6" strokeLinecap="round" />
      </svg>
    );
  }

  // 8. Jira Tilted Blue Diamond (exact match for image 1)
  if (nodeType === "jira_create_issue") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className}>
        <path d="M11.6 3.5 3.5 11.6a1 1 0 0 0 0 1.4l4.8 4.8a1 1 0 0 0 1.4 0l3.2-3.2-2.6-2.6 4.7-4.7-2-3.8a1 1 0 0 0-1.4 0Z" fill="#2684FF" />
        <path d="m14.8 9.2-3.6 3.6 3.5 3.5 5.8-5.8a1 1 0 0 0 0-1.4l-4.3-4.3a1 1 0 0 0-1.4 0v4.4Z" fill="#0052CC" />
      </svg>
    );
  }

  // 9. Crisp { } Code / Extractor Brackets (exact match for images 1 & 2)
  if (nodeType === "python_transform" || nodeType === "llm_structured_extract") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M8.5 5C6.8 5 6 5.9 6 7.5V10c0 1.1-.8 2-2 2 1.2 0 2 .9 2 2v2.5C6 18.1 6.8 19 8.5 19" />
        <path d="M15.5 5c1.7 0 2.5.9 2.5 2.5V10c0 1.1.8 2 2 2-1.2 0-2 .9-2 2v2.5c0 1.6-.8 2.5-2.5 2.5" />
      </svg>
    );
  }

  // 10. Official GitHub Octocat for github_event, n8n Tri-Node for webhook_inbound
  if (nodeType === "github_event") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
        />
      </svg>
    );
  }
  if (nodeType === "webhook_inbound") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="6" r="2.2" />
        <circle cx="6.5" cy="16.5" r="2.2" />
        <circle cx="17.5" cy="16.5" r="2.2" />
        <path d="M10.4 7.7 7.6 14.3M13.6 7.7l2.8 6.6M8.7 16.5h6.6" />
      </svg>
    );
  }

  // 11. Merge / Converge Arrow (exact match for Image 1 "Wait for all accounts")
  if (nodeType === "merge_branches") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M5 17h3.5a3 3 0 0 0 2.6-1.5l1.8-3a3 3 0 0 1 2.6-1.5H19" />
        <path d="m15.5 7.5 3.5 3.5-3.5 3.5" />
      </svg>
    );
  }

  // 12. RAG Vector Database / Postgres Stack
  if (nodeType === "rag_knowledge_search") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#60A5FA" strokeWidth="1.7" className={className}>
        <ellipse cx="12" cy="6.5" rx="7" ry="2.8" />
        <path d="M5 6.5v5c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8v-5" />
        <path d="M5 11.5v5c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8v-5" />
      </svg>
    );
  }

  // Remaining clean icons
  if (nodeType === "cron_schedule") return <Clock className={className} />;
  if (nodeType === "document_uploaded" || nodeType === "note_create") return <FileText className={className} />;
  if (nodeType === "email_received" || nodeType === "gmail_send") return <Mail className={`${className} text-sky-500`} />;
  if (nodeType === "if_condition") return <GitBranch className={className} />;
  if (nodeType === "switch_router") return <ListTree className={className} />;
  if (nodeType === "split_in_batches") return <Repeat className={className} />;
  if (nodeType === "delay_wait") return <Bell className={`${className} text-emerald-500`} />;
  if (nodeType === "task_create") return <CheckSquare className={className} />;
  if (nodeType === "calendar_create_event") return <Calendar className={className} />;
  if (nodeType === "http_request") return <Globe className={className} />;
  if (nodeType === "sticky_note") return <StickyNote className={`${className} text-amber-500`} />;
  if (nodeType === "manual_trigger") return <Zap className={className} />;

  return <Webhook className={className} />;
}
