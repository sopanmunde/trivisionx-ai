import type { Blueprint, CatalogNode, NodeCategory, NodeShape } from "./types";

export interface NodeVisualSpec {
  shape: NodeShape;
  tag: string;
  subtitle: string;
  accentHex: string;
  badgeClass: string;
}

const SHAPE_MAP: Record<string, NodeVisualSpec> = {
  // Triggers -> n8n D-Shaped Left-Rounded Pill
  cron_schedule: {
    shape: "trigger_d",
    tag: "Schedule Trigger",
    subtitle: "Cron interval",
    accentHex: "#71717a",
    badgeClass: "bg-muted text-muted-foreground border-border",
  },
  webhook_inbound: {
    shape: "trigger_d",
    tag: "Webhook Trigger",
    subtitle: "HTTP POST hook",
    accentHex: "#71717a",
    badgeClass: "bg-muted text-muted-foreground border-border",
  },
  document_uploaded: {
    shape: "trigger_d",
    tag: "Ingest Trigger",
    subtitle: "On file upload",
    accentHex: "#71717a",
    badgeClass: "bg-muted text-muted-foreground border-border",
  },
  email_received: {
    shape: "trigger_d",
    tag: "Inbox Trigger",
    subtitle: "On incoming mail",
    accentHex: "#38bdf8",
    badgeClass: "bg-muted text-muted-foreground border-border",
  },
  github_event: {
    shape: "trigger_d",
    tag: "GitHub Trigger",
    subtitle: "PR / Push webhook",
    accentHex: "#71717a",
    badgeClass: "bg-muted text-muted-foreground border-border",
  },
  manual_trigger: {
    shape: "trigger_d",
    tag: "Manual Trigger",
    subtitle: "On click run",
    accentHex: "#71717a",
    badgeClass: "bg-muted text-muted-foreground border-border",
  },

  // AI Agent Hubs -> Wide Rectangle with Bottom Diamond Ports (Chat model*, Memory, Tool)
  ai_agent_research: {
    shape: "agent_wide",
    tag: "AI Agent",
    subtitle: "Autonomous research loop",
    accentHex: "#8b5cf6",
    badgeClass: "bg-violet-500/12 text-violet-400 border-violet-500/30",
  },
  ai_agent_coding: {
    shape: "agent_wide",
    tag: "AI Code Agent",
    subtitle: "Audit & synthesize code",
    accentHex: "#6366f1",
    badgeClass: "bg-indigo-500/12 text-indigo-400 border-indigo-500/30",
  },
  ai_agent_analyst: {
    shape: "agent_wide",
    tag: "AI Analyst",
    subtitle: "Inspect structured metrics",
    accentHex: "#a855f7",
    badgeClass: "bg-purple-500/12 text-purple-400 border-purple-500/30",
  },

  // AI LLM Provider Circular Pods -> Wire upward into AI Agent Chat model*
  llm_model_google: {
    shape: "sub_circle",
    tag: "Chat Model",
    subtitle: "Gemini 2.5 Flash",
    accentHex: "#38bdf8",
    badgeClass: "bg-sky-500/12 text-sky-400 border-sky-500/30",
  },
  llm_model_anthropic: {
    shape: "sub_circle",
    tag: "Chat Model",
    subtitle: "Claude Sonnet 4",
    accentHex: "#f59e0b",
    badgeClass: "bg-amber-500/12 text-amber-400 border-amber-500/30",
  },
  llm_model_openai: {
    shape: "sub_circle",
    tag: "Chat Model",
    subtitle: "OpenAI GPT-4o",
    accentHex: "#10b981",
    badgeClass: "bg-emerald-500/12 text-emerald-400 border-emerald-500/30",
  },
  llm_model_groq: {
    shape: "sub_circle",
    tag: "Chat Model",
    subtitle: "Llama 3.3 Groq",
    accentHex: "#fb7185",
    badgeClass: "bg-rose-500/12 text-rose-400 border-rose-500/30",
  },
  llm_model_ollama: {
    shape: "sub_circle",
    tag: "Chat Model",
    subtitle: "Local Ollama",
    accentHex: "#94a3b8",
    badgeClass: "bg-muted text-foreground border-border",
  },

  // Action Tiles (Compact Rounded Squares with Title + Subtitle below)
  llm_structured_extract: {
    shape: "action_tile",
    tag: "Extractor",
    subtitle: "Parse JSON schema",
    accentHex: "#a855f7",
    badgeClass: "bg-muted text-foreground border-border",
  },
  rag_knowledge_search: {
    shape: "action_tile",
    tag: "Vector Store",
    subtitle: "Search: Knowledge",
    accentHex: "#60a5fa",
    badgeClass: "bg-muted text-foreground border-border",
  },
  if_condition: {
    shape: "branch_tile",
    tag: "IF Branch",
    subtitle: "True / False gate",
    accentHex: "#f59e0b",
    badgeClass: "bg-muted text-foreground border-border",
  },
  switch_router: {
    shape: "switch_tile",
    tag: "Switch",
    subtitle: "Multi-path route",
    accentHex: "#fb923c",
    badgeClass: "bg-muted text-foreground border-border",
  },
  split_in_batches: {
    shape: "action_tile",
    tag: "Loop Items",
    subtitle: "Split in batches",
    accentHex: "#eab308",
    badgeClass: "bg-muted text-foreground border-border",
  },
  merge_branches: {
    shape: "merge_tile",
    tag: "Merge",
    subtitle: "Wait for all inputs",
    accentHex: "#71717a",
    badgeClass: "bg-muted text-foreground border-border",
  },
  python_transform: {
    shape: "action_tile",
    tag: "Code Node",
    subtitle: "Run Python AST",
    accentHex: "#f59e0b",
    badgeClass: "bg-muted text-foreground border-border",
  },

  // Wide Wait / Approval Capsule ("Send and wait")
  delay_wait: {
    shape: "wait_stadium",
    tag: "Wait / Approval",
    subtitle: "Send and wait",
    accentHex: "#10b981",
    badgeClass: "bg-emerald-500/12 text-emerald-400 border-emerald-500/30",
  },

  slack_webhook: {
    shape: "action_tile",
    tag: "Slack",
    subtitle: "Post: Message",
    accentHex: "#10b981",
    badgeClass: "bg-muted text-foreground border-border",
  },
  composio_action: {
    shape: "action_tile",
    tag: "Composio App",
    subtitle: "OAuth app action",
    accentHex: "#10b981",
    badgeClass: "bg-emerald-500/12 text-emerald-400 border-emerald-500/30",
  },
  teams_webhook: {
    shape: "action_tile",
    tag: "MS Teams",
    subtitle: "Post: Card",
    accentHex: "#6366f1",
    badgeClass: "bg-muted text-foreground border-border",
  },
  gmail_send: {
    shape: "action_tile",
    tag: "Email",
    subtitle: "Send: Digest",
    accentHex: "#38bdf8",
    badgeClass: "bg-muted text-foreground border-border",
  },
  jira_create_issue: {
    shape: "action_tile",
    tag: "Jira",
    subtitle: "Create: Issue",
    accentHex: "#2684ff",
    badgeClass: "bg-muted text-foreground border-border",
  },
  notion_create_page: {
    shape: "action_tile",
    tag: "Notion",
    subtitle: "Create: Database Page",
    accentHex: "#71717a",
    badgeClass: "bg-muted text-foreground border-border",
  },
  confluence_publish: {
    shape: "action_tile",
    tag: "Confluence",
    subtitle: "Publish: Page",
    accentHex: "#38bdf8",
    badgeClass: "bg-muted text-foreground border-border",
  },
  task_create: {
    shape: "action_tile",
    tag: "Task",
    subtitle: "Create: Follow-up",
    accentHex: "#10b981",
    badgeClass: "bg-muted text-foreground border-border",
  },
  note_create: {
    shape: "action_tile",
    tag: "Note",
    subtitle: "Save: Markdown",
    accentHex: "#14b8a6",
    badgeClass: "bg-muted text-foreground border-border",
  },
  calendar_create_event: {
    shape: "action_tile",
    tag: "Calendar",
    subtitle: "Schedule: Event",
    accentHex: "#14b8a6",
    badgeClass: "bg-muted text-foreground border-border",
  },
  http_request: {
    shape: "action_tile",
    tag: "HTTP Request",
    subtitle: "POST: External API",
    accentHex: "#71717a",
    badgeClass: "bg-muted text-foreground border-border",
  },
  sticky_note: {
    shape: "sticky_note",
    tag: "Sticky Note",
    subtitle: "Canvas annotation",
    accentHex: "#f59e0b",
    badgeClass: "bg-amber-500/12 text-amber-400 border-amber-500/30",
  },
};

export function resolveNodeVisualSpec(nodeType: string, category: NodeCategory): NodeVisualSpec {
  if (SHAPE_MAP[nodeType]) return SHAPE_MAP[nodeType];
  if (nodeType.startsWith("llm_model_")) return SHAPE_MAP.llm_model_google;
  if (category === "trigger") return SHAPE_MAP.webhook_inbound;
  if (category === "ai") return SHAPE_MAP.ai_agent_research;
  if (category === "logic") return SHAPE_MAP.if_condition;
  return SHAPE_MAP.http_request;
}

export const DEFAULT_CATALOG_NODES: CatalogNode[] = [
  { type: "cron_schedule", label: "Schedule Trigger", category: "trigger", description: "Fires automatically on cron interval.", default_config: { cron_expression: "0 9 * * 1-5", timezone: "UTC" } },
  { type: "webhook_inbound", label: "Webhook Received", category: "trigger", description: "Starts on signed HTTPS POST payload.", default_config: { method: "POST", auth_mode: "token" } },
  { type: "github_event", label: "GitHub PR Hook", category: "trigger", description: "Listens for pull_request or push hooks.", default_config: { events: ["pull_request.opened"] } },
  { type: "email_received", label: "New Email Trigger", category: "trigger", description: "Triggers on new inbox mail events.", default_config: { label: "Inbox", query: "" } },
  { type: "document_uploaded", label: "File Uploaded", category: "trigger", description: "Fires on PDF/DOCX ingest.", default_config: { file_types: [".pdf", ".docx"] } },
  { type: "manual_trigger", label: "Manual Run", category: "trigger", description: "Run immediately on demand.", default_config: {} },

  { type: "ai_agent_research", label: "AI Research Agent", category: "ai", description: "LangGraph research agent with Chat model, Memory & Tool sub-ports.", default_config: { provider: "google", query: "{{ $json.prompt }}" } },
  { type: "ai_agent_coding", label: "AI Coding Agent", category: "ai", description: "Autonomous diff audit, code review & test reasoning.", default_config: { provider: "anthropic", query: "{{ $json.prompt }}" } },
  { type: "ai_agent_analyst", label: "AI Data Analyst", category: "ai", description: "Quantitative insight synthesis & anomaly detection.", default_config: { provider: "openai", query: "{{ $json.prompt }}" } },
  { type: "llm_model_google", label: "Gemini 2.5 Flash", category: "ai", description: "Attach Google Gemini model to AI Agent.", default_config: { provider: "google", model: "gemini-2.5-flash", temperature: 0.2 } },
  { type: "llm_model_anthropic", label: "Claude Sonnet 4", category: "ai", description: "Attach Anthropic Claude model to AI Agent.", default_config: { provider: "anthropic", model: "claude-sonnet-4-20250514", temperature: 0.2 } },
  { type: "llm_model_openai", label: "OpenAI GPT-4o", category: "ai", description: "Attach OpenAI GPT-4o model to AI Agent.", default_config: { provider: "openai", model: "gpt-4o", temperature: 0.2 } },
  { type: "llm_model_groq", label: "Groq Llama 3.3", category: "ai", description: "Attach ultra-fast Groq LPU model.", default_config: { provider: "groq", model: "llama-3.3-70b-versatile", temperature: 0.2 } },
  { type: "llm_model_ollama", label: "Ollama Local", category: "ai", description: "Attach local offline Ollama LLM.", default_config: { provider: "ollama", model: "llama3.2", temperature: 0.2 } },
  { type: "llm_structured_extract", label: "Parse Output", category: "ai", description: "Extract structured JSON fields from text.", default_config: { provider: "google", instruction: "Extract priority & summary.", fields: ["priority", "category", "summary"] } },
  { type: "rag_knowledge_search", label: "Read Policy Docs", category: "ai", description: "Semantic vector retrieval across Pinecone.", default_config: { query: "{{ $json.query }}", top_k: 5 } },

  { type: "if_condition", label: "IF Gate", category: "logic", description: "True / False conditional split router.", default_config: { left: "{{ $json.priority }}", operator: "equals", right: "high" } },
  { type: "switch_router", label: "Switch Router", category: "logic", description: "Multi-branch category routing board.", default_config: { field: "{{ $json.category }}", cases: ["urgent", "normal"] } },
  { type: "split_in_batches", label: "Split In Batches", category: "logic", description: "Batch array splitting & iteration.", default_config: { batch_size: 5 } },
  { type: "merge_branches", label: "Wait for all branches", category: "logic", description: "Combines parallel branch inputs.", default_config: { mode: "combine" } },
  { type: "python_transform", label: "Code Transform", category: "logic", description: "Isolated AST-safe Python script runner.", default_config: { code: "import json\nprint(json.dumps({'ok': True}))" } },
  { type: "delay_wait", label: "Wait / Delay", category: "logic", description: "Pause execution for a fixed duration.", default_config: { seconds: 3 } },

  { type: "slack_webhook", label: "Post to Slack", category: "integration", description: "Posts message to configured Slack channel.", default_config: { channel: "#ops-alerts", title: "{{ $json.title }}", message: "{{ $json.summary }}" } },
  { type: "composio_action", label: "Composio App Action", category: "integration", description: "Runs OAuth-connected Gmail, Slack, Notion, GitHub, Jira & 500+ app actions.", default_config: { app: "gmail", action_slug: "GMAIL_FETCH_EMAILS", connected_account_id: "", arguments: { query: "is:unread", max_results: 10 } } },
  { type: "teams_webhook", label: "Notify MS Teams", category: "integration", description: "Posts Adaptive Card to Teams.", default_config: { title: "{{ $json.title }}", message: "{{ $json.summary }}" } },
  { type: "gmail_send", label: "Send Email", category: "integration", description: "Dispatches SMTP / Gmail digest.", default_config: { to: "", subject: "Workflow Digest", body: "{{ $json.summary }}" } },
  { type: "jira_create_issue", label: "Create Jira Issue", category: "integration", description: "Opens structured Jira issue.", default_config: { summary: "{{ $json.title }}", description: "{{ $json.summary }}", issue_type: "Task" } },
  { type: "notion_create_page", label: "Create Notion Page", category: "integration", description: "Publishes markdown blocks to Notion.", default_config: { title: "{{ $json.title }}", content: "{{ $json.summary }}" } },
  { type: "confluence_publish", label: "Publish Confluence", category: "integration", description: "Creates Confluence documentation page.", default_config: { title: "{{ $json.title }}", content: "{{ $json.summary }}" } },
  { type: "task_create", label: "Create Task", category: "integration", description: "Adds task to workspace board.", default_config: { title: "{{ $json.summary }}", priority: "high" } },
  { type: "note_create", label: "Save Note", category: "integration", description: "Stores note in TriVisionX Notes.", default_config: { title: "{{ $json.title }}", content: "{{ $json.summary }}" } },
  { type: "calendar_create_event", label: "Schedule Event", category: "integration", description: "Adds event to workspace Calendar.", default_config: { title: "{{ $json.title }}", description: "{{ $json.summary }}" } },
  { type: "http_request", label: "HTTP Webhook Call", category: "integration", description: "SSRF-checked HTTPS GET/POST request.", default_config: { method: "POST", url: "https://api.example.com/hook", body: "{{ $json }}" } },
  { type: "sticky_note", label: "Sticky Note", category: "integration", description: "Canvas documentation note.", default_config: { note: "Document this branch or credential note.", color: "amber" } },
];

export const DEFAULT_BLUEPRINTS: Blueprint[] = [
  {
    id: "bp_claim_investigation",
    title: "AI Agent · Investigate & Slack Review",
    category: "Operations",
    prompt: "On webhook refund claim, look up order history, investigate with AI Agent + Claude + Notion Policy + HTTP Tracker, parse JSON verdict, and request Slack review.",
    trigger_type: "webhook",
    nodes: [
      { id: "n1", type: "webhook_inbound", label: "Claim Requested", category: "trigger", position: { x: 40, y: 120 }, config: { method: "POST" } },
      { id: "n2", type: "rag_knowledge_search", label: "Lookup the order", category: "ai", position: { x: 240, y: 40 }, config: { query: "order lookup", top_k: 5 } },
      { id: "n3", type: "ai_agent_research", label: "Investigate the claim", category: "ai", position: { x: 430, y: 118 }, config: { provider: "anthropic", query: "Evaluate refund eligibility against policy" } },
      { id: "llm_1", type: "llm_model_anthropic", label: "Claude Sonnet 4", category: "ai", position: { x: 265, y: 315 }, config: { provider: "anthropic", model: "claude-sonnet-4-20250514", temperature: 0.2 } },
      { id: "tool_1", type: "notion_create_page", label: "Read refund policy", category: "integration", position: { x: 410, y: 315 }, config: { title: "Policy Docs" } },
      { id: "tool_2", type: "http_request", label: "Track delivery", category: "integration", position: { x: 560, y: 315 }, config: { method: "GET", url: "https://api.carrier.example/track" } },
      { id: "n4", type: "python_transform", label: "Parse the verdict", category: "logic", position: { x: 750, y: 120 }, config: { code: "import json\nprint(json.dumps({'approved': True}))" } },
      { id: "n5", type: "slack_webhook", label: "Request review on Slack", category: "integration", position: { x: 960, y: 120 }, config: { channel: "#finance", title: "Refund Review", message: "{{ $node[\"n3\"].json.summary }}" } },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2" },
      { id: "e2", source: "n2", target: "n3" },
      { id: "e_llm_1", source: "llm_1", target: "n3", target_handle: "model", label: "Chat model" },
      { id: "e_mem_1", source: "tool_1", target: "n3", target_handle: "memory", label: "Policy" },
      { id: "e_tool_1", source: "tool_2", target: "n3", target_handle: "tools", label: "Tool" },
      { id: "e3", source: "n3", target: "n4" },
      { id: "e4", source: "n4", target: "n5" },
    ],
  },
  {
    id: "bp_onboarding_fanout",
    title: "Multi-App Fanout + Merge Pipeline",
    category: "IT & HR",
    prompt: "When triggered, format account payload, fan out in parallel to Slack, Jira, and Notion, wait/merge all accounts, and notify manager on Slack.",
    trigger_type: "webhook",
    nodes: [
      { id: "n1", type: "webhook_inbound", label: "New Hire Trigger", category: "trigger", position: { x: 40, y: 170 }, config: { method: "POST" } },
      { id: "n2", type: "python_transform", label: "Prepare Accounts", category: "logic", position: { x: 240, y: 170 }, config: { code: "import json\nprint(json.dumps({'ready': True}))" } },
      { id: "n3", type: "slack_webhook", label: "Add To Channels", category: "integration", position: { x: 470, y: 30 }, config: { channel: "#welcome" } },
      { id: "n4", type: "jira_create_issue", label: "Create Jira Account", category: "integration", position: { x: 470, y: 170 }, config: { summary: "Provision Jira Access" } },
      { id: "n5", type: "notion_create_page", label: "Create Checklist", category: "integration", position: { x: 470, y: 310 }, config: { title: "Onboarding Page" } },
      { id: "n6", type: "merge_branches", label: "Wait for all accounts", category: "logic", position: { x: 700, y: 170 }, config: { mode: "combine" } },
      { id: "n7", type: "slack_webhook", label: "Tell the manager", category: "integration", position: { x: 910, y: 170 }, config: { channel: "#managers", message: "Onboarding Complete" } },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2" },
      { id: "e2", source: "n2", target: "n3" },
      { id: "e3", source: "n2", target: "n4" },
      { id: "e4", source: "n2", target: "n5" },
      { id: "e5", source: "n3", target: "n6", target_handle: "in_1" },
      { id: "e6", source: "n4", target: "n6", target_handle: "in_2" },
      { id: "e7", source: "n5", target: "n6", target_handle: "in_2" },
      { id: "e8", source: "n6", target: "n7" },
    ],
  },
  {
    id: "bp_composio_email_slack",
    title: "Daily Gmail Unread Digest -> Slack (Composio)",
    category: "Composio OAuth",
    prompt: "Every morning at 9am fetch unread Gmail messages via Composio, summarize key action items with AI, pause for approval, and post summary to Slack #general.",
    trigger_type: "cron",
    cron_expression: "0 9 * * *",
    nodes: [
      { id: "n1", type: "cron_schedule", label: "Daily 09:00 UTC", category: "trigger", position: { x: 40, y: 150 }, config: { cron_expression: "0 9 * * *", timezone: "UTC" } },
      { id: "n2", type: "composio_action", label: "Fetch Unread Gmail", category: "integration", position: { x: 260, y: 150 }, config: { app: "gmail", action_slug: "GMAIL_FETCH_EMAILS", arguments: { query: "is:unread", max_results: 10 } } },
      { id: "n3", type: "llm_structured_extract", label: "Summarize Unread Emails", category: "ai", position: { x: 490, y: 150 }, config: { provider: "google", instruction: "Summarize unread emails into urgent action items and executive bullets." } },
      { id: "n4", type: "composio_action", label: "Post Summary to Slack", category: "integration", position: { x: 730, y: 150 }, requires_approval: true, config: { app: "slack", action_slug: "SLACK_SEND_MESSAGE", arguments: { channel: "#general", text: "{{ $node[\"n3\"].json.summary }}" } } },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2" },
      { id: "e2", source: "n2", target: "n3" },
      { id: "e3", source: "n3", target: "n4" },
    ],
  },
];

export type NodeFieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "boolean"
  | "string_array"
  | "json";

export type NodeFieldSchema = {
  key: string;
  label: string;
  type: NodeFieldType;
  required?: boolean;
  placeholder?: string;
  options?: Array<{ label: string; value: string }>;
  min?: number;
  max?: number;
  step?: number;
  help?: string;
};

export const NODE_FIELD_SCHEMAS: Record<string, NodeFieldSchema[]> = {
  cron_schedule: [
    { key: "cron_expression", label: "Cron Expression", type: "text", required: true, placeholder: "0 9 * * 1-5" },
    { key: "timezone", label: "Timezone (IANA)", type: "text", placeholder: "UTC" },
  ],
  webhook_inbound: [
    {
      key: "method",
      label: "HTTP Method",
      type: "select",
      options: [
        { label: "POST", value: "POST" },
        { label: "PUT", value: "PUT" },
      ],
    },
    {
      key: "auth_mode",
      label: "Auth Mode",
      type: "select",
      options: [
        { label: "HMAC-SHA256 Token", value: "token" },
        { label: "HMAC + Timestamp", value: "timestamp_hmac" },
      ],
    },
  ],
  github_event: [
    { key: "events", label: "Subscribed Events", type: "string_array", placeholder: "pull_request.opened, push" },
  ],
  email_received: [
    { key: "label", label: "Mailbox Label", type: "text", placeholder: "Inbox" },
    { key: "query", label: "Filter Query", type: "text", placeholder: "subject:invoice" },
  ],
  document_uploaded: [
    { key: "file_types", label: "Allowed Extensions", type: "string_array", placeholder: ".pdf, .docx" },
  ],
  ai_agent_research: [
    {
      key: "provider",
      label: "Default Provider",
      type: "select",
      options: [
        { label: "Google Gemini", value: "google" },
        { label: "Anthropic Claude", value: "anthropic" },
        { label: "OpenAI GPT", value: "openai" },
        { label: "Groq Llama", value: "groq" },
      ],
    },
    { key: "query", label: "Agent Instruction", type: "textarea", required: true, placeholder: "{{ $json.prompt }}" },
  ],
  ai_agent_coding: [
    {
      key: "provider",
      label: "Default Provider",
      type: "select",
      options: [
        { label: "Anthropic Claude", value: "anthropic" },
        { label: "OpenAI GPT", value: "openai" },
        { label: "Google Gemini", value: "google" },
      ],
    },
    { key: "query", label: "Audit / Coding Task", type: "textarea", required: true },
  ],
  ai_agent_analyst: [
    {
      key: "provider",
      label: "Default Provider",
      type: "select",
      options: [
        { label: "OpenAI GPT", value: "openai" },
        { label: "Google Gemini", value: "google" },
        { label: "Anthropic Claude", value: "anthropic" },
      ],
    },
    { key: "query", label: "Analysis Prompt", type: "textarea", required: true },
  ],
  llm_structured_extract: [
    { key: "instruction", label: "Extraction Instruction", type: "textarea", required: true },
    { key: "fields", label: "Output Fields", type: "string_array", placeholder: "priority, category, summary" },
  ],
  rag_knowledge_search: [
    { key: "query", label: "Semantic Query", type: "text", required: true },
    { key: "top_k", label: "Top K Results", type: "number", min: 1, max: 20, step: 1 },
  ],
  if_condition: [
    { key: "left", label: "Left Expression", type: "text", required: true, placeholder: "{{ $json.priority }}" },
    {
      key: "operator",
      label: "Operator",
      type: "select",
      options: [
        { label: "Equals (==)", value: "equals" },
        { label: "Not Equals (!=)", value: "not_equals" },
        { label: "Contains", value: "contains" },
        { label: "Not Contains", value: "not_contains" },
        { label: "Greater Than (>)", value: "gt" },
        { label: "Less Than (<)", value: "lt" },
        { label: "Regex Match", value: "regex" },
        { label: "Is Empty", value: "is_empty" },
        { label: "Is Not Empty", value: "is_not_empty" },
      ],
    },
    { key: "right", label: "Comparison Value", type: "text", placeholder: "high" },
  ],
  switch_router: [
    { key: "field", label: "Switch Value", type: "text", required: true, placeholder: "{{ $json.category }}" },
    { key: "cases", label: "Branch Cases", type: "string_array", placeholder: "urgent, normal, low" },
  ],
  split_in_batches: [
    { key: "batch_size", label: "Batch Size", type: "number", min: 1, max: 500, step: 1 },
  ],
  delay_wait: [
    { key: "seconds", label: "Delay Seconds", type: "number", min: 0, max: 30, step: 1 },
  ],
  python_transform: [
    { key: "code", label: "Python Transform (`data` -> `result`)", type: "textarea", required: true },
  ],
  slack_webhook: [
    { key: "channel", label: "Channel", type: "text", placeholder: "#ops-alerts" },
    { key: "title", label: "Message Title", type: "text" },
    { key: "message", label: "Message Body", type: "textarea", required: true },
  ],
  composio_action: [
    {
      key: "app",
      label: "Composio App Toolkit",
      type: "select",
      required: true,
      options: [
        { label: "Gmail (gmail)", value: "gmail" },
        { label: "Slack (slack)", value: "slack" },
        { label: "Notion (notion)", value: "notion" },
        { label: "GitHub (github)", value: "github" },
        { label: "Jira (jira)", value: "jira" },
      ],
    },
    { key: "action_slug", label: "Composio Action Slug", type: "text", required: true, placeholder: "GMAIL_FETCH_EMAILS" },
    { key: "connected_account_id", label: "Connected Account ID (optional override)", type: "text", placeholder: "Auto-uses your active Composio connection" },
    { key: "arguments", label: "Action Arguments (JSON / $json refs)", type: "json", required: true },
  ],
  teams_webhook: [
    { key: "title", label: "Card Title", type: "text" },
    { key: "message", label: "Message Body", type: "textarea", required: true },
  ],
  gmail_send: [
    { key: "to", label: "Recipient Email", type: "text", required: true, placeholder: "team@company.com" },
    { key: "subject", label: "Subject", type: "text", required: true },
    { key: "body", label: "Email Body", type: "textarea", required: true },
  ],
  jira_create_issue: [
    { key: "summary", label: "Issue Summary", type: "text", required: true },
    { key: "description", label: "Issue Description", type: "textarea" },
    {
      key: "issue_type",
      label: "Issue Type",
      type: "select",
      options: [
        { label: "Task", value: "Task" },
        { label: "Bug", value: "Bug" },
        { label: "Story", value: "Story" },
      ],
    },
  ],
  notion_create_page: [
    { key: "title", label: "Page Title", type: "text", required: true },
    { key: "content", label: "Markdown Content", type: "textarea" },
  ],
  confluence_publish: [
    { key: "title", label: "Page Title", type: "text", required: true },
    { key: "content", label: "Content", type: "textarea" },
  ],
  http_request: [
    {
      key: "method",
      label: "HTTP Method",
      type: "select",
      options: [
        { label: "POST", value: "POST" },
        { label: "GET", value: "GET" },
        { label: "PUT", value: "PUT" },
        { label: "PATCH", value: "PATCH" },
        { label: "DELETE", value: "DELETE" },
      ],
    },
    { key: "url", label: "Target URL (HTTPS/Public)", type: "text", required: true, placeholder: "https://api.example.com/hook" },
    { key: "body", label: "JSON Payload / Expression", type: "json" },
    { key: "ignore_http_errors", label: "Ignore Non-2xx Status", type: "boolean" },
  ],
  sticky_note: [
    { key: "note", label: "Annotation Note", type: "textarea" },
  ],
};
