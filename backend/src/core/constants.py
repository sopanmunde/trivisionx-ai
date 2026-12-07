
GEMINI_FALLBACK_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
]

ANTHROPIC_FALLBACK_MODELS = [
    "claude-sonnet-4-20250514",
    "claude-3-5-haiku-latest",
    "claude-3-opus-latest",
]

GROQ_FALLBACK_MODELS = [
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "mixtral-8x7b-32768",
]

MISTRAL_FALLBACK_MODELS = [
    "mistral-large-latest",
    "mistral-small-latest",
    "open-mistral-nemo",
]

SUPPORTED_PROVIDERS = [
    "anthropic", "google", "groq", "mistral", "openai", "cohere",
]

DEFAULT_MODEL_MAP = {
    "anthropic": "claude-sonnet-4-20250514",
    "google":    "gemini-2.5-flash",
    "groq":      "llama-3.3-70b-versatile",
    "mistral":   "mistral-large-latest",
    "openai":    "gpt-4o",
    "cohere":    "command-r-plus",
    "ollama":    "llama3.2",
    "lmstudio":  "local-model",
    "vllm":      "local-model",
    "custom":    "custom",
}


WORKFLOW_TYPES = [
    "research",
    "summary",
    "technical",
    "competitive",
    "coding",
    "data_analysis",
]

DEFAULT_CHUNK_SIZE = 1000
DEFAULT_CHUNK_OVERLAP = 200
LARGE_CHUNK_SIZE = 2000
LARGE_CHUNK_OVERLAP = 400
SMALL_CHUNK_SIZE = 512
SMALL_CHUNK_OVERLAP = 64

DEFAULT_TOP_K = 6
MAX_TOP_K = 20
MMR_LAMBDA = 0.6

ALLOWED_EXTENSIONS = {
    ".pdf", ".docx", ".doc", ".txt", ".rtf", ".odt",
    ".xlsx", ".csv",
    ".pptx",
    ".html", ".htm", ".md", ".mdx", ".rst",
    ".json", ".jsonl", ".xml", ".yaml", ".yml",
    ".py", ".js", ".ts", ".jsx", ".tsx", ".java", ".cpp", ".c", ".cs",
    ".go", ".rs", ".rb", ".php", ".sh", ".sql",
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".tiff", ".svg",
}
MAX_FILE_SIZE_MB = 5
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

SSE_RETRY_MS = 3000

RATE_LIMIT_CHAT = "30/minute"
RATE_LIMIT_UPLOAD = "10/minute"
RATE_LIMIT_REPORT = "5/minute"
RATE_LIMIT_CONTACT = "5/minute"
RATE_LIMIT_DEFAULT = "60/minute"

COLLECTION_USERS = "users"
COLLECTION_CONVERSATIONS = "conversations"
COLLECTION_MESSAGES = "messages"
COLLECTION_DOCUMENTS = "documents"
COLLECTION_REPORTS = "reports"
COLLECTION_CONTACTS = "contacts"
COLLECTION_TASKS = "tasks"
COLLECTION_EVENTS = "events"
COLLECTION_EMAILS = "emails"
COLLECTION_PROVIDERS = "llm_providers"
COLLECTION_API_KEYS = "api_keys"
COLLECTION_NOTES = "notes"
COLLECTION_INTEGRATIONS = "integrations"
COLLECTION_USER_MEMORY = "user_memory"
COLLECTION_AUDIT_LOGS = "audit_logs"
COLLECTION_WORKFLOWS = "workflows"
COLLECTION_WORKFLOW_LOGS = "workflow_logs"
COLLECTION_WORKFLOW_VERSIONS = "workflow_versions"
COLLECTION_WORKFLOW_DOCUMENTS = "workflow_documents"
COLLECTION_WORKFLOW_EXECUTIONS = "workflow_executions"
COLLECTION_NODE_EXECUTIONS = "node_executions"
COLLECTION_WORKFLOW_APPROVALS = "workflow_approvals"
COLLECTION_COMPOSIO_CONNECTIONS = "composio_connections"
COLLECTION_TELEMETRY = "telemetry_logs"
COLLECTION_OAUTH_STATES = "oauth_states"
COLLECTION_COMPETITIVE_REPORTS = "competitive_reports"

REDIS_TTL_SECONDS = 3600          # 1 hour default TTL for RAG query cache
CACHE_RAG_PREFIX = "rag:query:"
CACHE_REPORT_PREFIX = "rag:report:"
