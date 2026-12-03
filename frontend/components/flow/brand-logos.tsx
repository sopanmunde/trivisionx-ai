import { cn } from "@/lib/utils";

/**
 * Recognizable official brand marks with faithful color combinations.
 * Used across the Marketing Landing Page and Workspace Studio.
 */
export function BrandLogo({
  brand,
  className = "size-5",
}: {
  brand:
    | "google"
    | "gemini"
    | "gmail"
    | "anthropic"
    | "openai"
    | "github"
    | "microsoft"
    | "slack"
    | "notion"
    | "jira"
    | "python"
    | "mongodb"
    | "pinecone"
    | "groq"
    | "ollama"
    | "amazon"
    | "deloitte"
    | "evernote"
    | "fedex"
    | "hubspot"
    | "walmart";
  className?: string;
}) {
  switch (brand) {
    case "google":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-label="Google">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
      );

    case "gemini":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-label="Google Gemini">
          <defs>
            <linearGradient id="geminiOfficialGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4285F4" />
              <stop offset="52%" stopColor="#9B72CB" />
              <stop offset="100%" stopColor="#D96570" />
            </linearGradient>
          </defs>
          <path
            fill="url(#geminiOfficialGrad)"
            d="M12 2C12.68 7.52 16.48 11.32 22 12C16.48 12.68 12.68 16.48 12 22C11.32 16.48 7.52 12.68 2 12C7.52 11.32 11.32 7.52 12 2Z"
          />
        </svg>
      );

    case "gmail":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-label="Gmail">
          <path fill="#4285F4" d="M2 6.5v11A1.5 1.5 0 0 0 3.5 19H6V9.2L2 6.5Z" />
          <path fill="#34A853" d="M22 6.5v11a1.5 1.5 0 0 1-1.5 1.5H18V9.2l4-2.7Z" />
          <path fill="#FBBC05" d="M18 9.2V4.5l4 2v2.7l-4 3.1V9.2Z" />
          <path fill="#EA4335" d="M6 9.2 12 13.7 18 9.2V4.5L12 9 6 4.5v4.7Z" />
          <path fill="#C5221F" d="M2 6.5v2.7l4 3.1V4.5l-4 2Z" />
        </svg>
      );

    case "anthropic":
      return (
        <svg viewBox="0 0 24 24" fill="#D97757" className={className} aria-label="Anthropic Claude">
          <path d="M13.9 5h-2.3l4.6 14h2.3L13.9 5Zm-4.9 0L4.4 19h2.3l1.1-3.4h4.4l.8 2.4h2.2L10.3 5H9Zm-.4 8.5 1.5-4.8 1.6 4.8H8.6Z" />
        </svg>
      );

    case "openai":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#10A37F" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-label="OpenAI">
          <path d="M12 3.2 16.6 5.9v5.4L12 14l-4.6-2.7V5.9L12 3.2Z" />
          <path d="M7.4 8.6 12 11.3l4.6-2.7" />
          <path d="M7.4 15.4 12 12.7l4.6 2.7" />
          <path d="M12 14v6.8" />
          <circle cx="12" cy="12" r="8.8" strokeOpacity="0.45" />
        </svg>
      );

    case "github":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={cn("text-foreground", className)} aria-label="GitHub">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
          />
        </svg>
      );

    case "microsoft":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-label="Microsoft">
          <rect x="2" y="2" width="9.2" height="9.2" fill="#F25022" />
          <rect x="12.8" y="2" width="9.2" height="9.2" fill="#7FBA00" />
          <rect x="2" y="12.8" width="9.2" height="9.2" fill="#00A4EF" />
          <rect x="12.8" y="12.8" width="9.2" height="9.2" fill="#FFB900" />
        </svg>
      );

    case "slack":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Slack">
          <path d="M6 15a2 2 0 1 1-2-2h2v2Zm1 0a2 2 0 0 1 4 0v5a2 2 0 0 1-4 0v-5Z" fill="#E01E5A" />
          <path d="M9 6a2 2 0 1 1 2-2v2H9Zm0 1a2 2 0 0 1 0 4H4a2 2 0 0 1 0-4h5Z" fill="#36C5F0" />
          <path d="M18 9a2 2 0 1 1 2 2h-2V9Zm-1 0a2 2 0 0 1-4 0V4a2 2 0 0 1 4 0v5Z" fill="#2EB67D" />
          <path d="M15 18a2 2 0 1 1-2 2v-2h2Zm0-1a2 2 0 0 1 0-4h5a2 2 0 0 1 0 4h-5Z" fill="#ECB22E" />
        </svg>
      );

    case "notion":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className={cn("text-foreground", className)} aria-label="Notion">
          <path d="M4.5 6.5 14 4.2l5.5 2.3v11l-9.5 2.3-5.5-2.3v-11Z" />
          <path d="M4.5 6.5 10 8.8l9.5-2.3" />
          <path d="M10 8.8v11" />
          <path d="M12.5 11.2v5.4l3-4.6v4.6" strokeLinecap="round" />
        </svg>
      );

    case "jira":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Jira">
          <path d="M11.6 3.5 3.5 11.6a1 1 0 0 0 0 1.4l4.8 4.8a1 1 0 0 0 1.4 0l3.2-3.2-2.6-2.6 4.7-4.7-2-3.8a1 1 0 0 0-1.4 0Z" fill="#2684FF" />
          <path d="m14.8 9.2-3.6 3.6 3.5 3.5 5.8-5.8a1 1 0 0 0 0-1.4l-4.3-4.3a1 1 0 0 0-1.4 0v4.4Z" fill="#0052CC" />
        </svg>
      );

    case "python":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Python">
          <path
            fill="#3776AB"
            d="M11.9 2C7.8 2 8.1 3.8 8.1 3.8v1.9h3.9v.6H6.6S4 6 4 9.8c0 3.8 2.3 3.7 2.3 3.7h1.4v-1.8s-.1-2.3 2.2-2.3h3.9s2.1 0 2.1-2V4.1S16.2 2 11.9 2Zm-2.1 1.2a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4Z"
          />
          <path
            fill="#FFD43B"
            d="M12.1 22c4.1 0 3.8-1.8 3.8-1.8v-1.9H12v-.6h5.4S20 18 20 14.2c0-3.8-2.3-3.7-2.3-3.7h-1.4v1.8s.1 2.3-2.2 2.3h-3.9s-2.1 0-2.1 2v3.3S7.8 22 12.1 22Zm2.1-1.2a.7.7 0 1 1 0-1.4.7.7 0 0 1 0 1.4Z"
          />
        </svg>
      );

    case "mongodb":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="MongoDB">
          <path
            fill="#13AA52"
            d="M12 2s4.5 4.9 4.5 10.6c0 4.3-2.7 7.1-4.1 8.1l-.4 1.3-.4-1.3c-1.4-1-4.1-3.8-4.1-8.1C7.5 6.9 12 2 12 2Z"
          />
          <path stroke="#A5E8C0" strokeWidth="1.2" strokeLinecap="round" d="M12 6.5v13.5" />
        </svg>
      );

    case "pinecone":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="1.75" strokeLinejoin="round" className={className} aria-label="Pinecone Vector DB">
          <path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" />
          <path d="M12 2.5v19M4 7l8 4.5L20 7" />
        </svg>
      );

    case "groq":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#F55036" strokeWidth="1.9" className={className} aria-label="Groq">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l3 2" strokeLinecap="round" />
        </svg>
      );

    case "ollama":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={cn("text-foreground", className)} aria-label="Ollama">
          <circle cx="12" cy="13" r="6" />
          <path d="M9.5 7.5 8.5 4.5M14.5 7.5l1-3" strokeLinecap="round" />
          <circle cx="10.2" cy="12.5" r="0.9" fill="currentColor" />
          <circle cx="13.8" cy="12.5" r="0.9" fill="currentColor" />
        </svg>
      );

    case "amazon":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Amazon">
          <path
            d="M14.8 14.3c-1.1 0-2-.4-2.5-1.1-.4.7-1.4 1.1-2.5 1.1-1.6 0-2.8-1-2.8-2.6 0-1.7 1.3-2.6 3.5-2.6h1.3v-.4c0-1-.6-1.5-1.6-1.5-.8 0-1.4.3-1.6.9l-1.9-.3c.4-1.5 1.7-2.4 3.6-2.4 2.3 0 3.7 1.1 3.7 3.3v3.3c0 .6.2 1 .6 1.4l-1.5 1.1c-.2-.2-.3-.5-.3-.8Zm-2.5-2.8v-.7h-1.1c-1.1 0-1.7.4-1.7 1.1 0 .6.4 1 1.1 1 1 0 1.7-.6 1.7-1.4Z"
            fill="currentColor"
            className="text-foreground"
          />
          <path
            d="M3.2 16.7c5 3.3 12 3.5 17.3.7"
            stroke="#FF9900"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M18.6 15.8l2.8.8-1.4 2.5"
            stroke="#FF9900"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "deloitte":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Deloitte">
          <rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="currentColor" className="text-foreground/10" />
          <path
            d="M6.8 6.5h4.1c3.2 0 5.3 2 5.3 5.5s-2.1 5.5-5.3 5.5H6.8V6.5Zm3 2.5v6h1c1.6 0 2.5-1.1 2.5-3s-.9-3-2.5-3h-1Z"
            fill="currentColor"
            className="text-foreground"
          />
          <circle cx="17.8" cy="15.8" r="2.2" fill="#86BC25" />
        </svg>
      );

    case "evernote":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Evernote">
          <path
            fill="#00A82D"
            d="M7.8 3.2 4.3 6.7h3.5V3.2Zm1.5-.2v4.6a.9.9 0 0 1-.9.9H4v6.7c0 1.4 1 2.4 2.3 2.5l3 .2c.8.1 1.3-.5 1.3-1.2v-1c0-.5.4-.9.9-.9h1.2c.9 0 1.5.7 1.5 1.6v1.8c0 1 .7 1.8 1.8 1.8h1.5c1.4 0 2.5-1.1 2.5-2.6v-6.5c0-3.2-.6-5.2-1.8-6.4-.8-.9-2-1.3-3.7-1.4l-5.2-.1Zm5.9 7.8a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z"
          />
        </svg>
      );

    case "fedex":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="FedEx">
          <rect x="2" y="5" width="10" height="14" rx="2" fill="#4D148C" />
          <rect x="12" y="5" width="10" height="14" rx="2" fill="#FF6600" />
          <path d="M5.2 15V9h4v1.7H7.1v.9h1.8v1.6H7.1V15H5.2Z" fill="#FFFFFF" />
          <path d="M14.2 15V9h4.6v1.7h-2.7v.6h2.3v1.5h-2.3v.6h2.8V15h-4.7Z" fill="#FFFFFF" />
        </svg>
      );

    case "hubspot":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="HubSpot">
          <path
            d="M16.9 9.2V6.8a1.7 1.7 0 1 0-1.6 0v2.4a4.4 4.4 0 0 0-2.5 1l-5.6-4.2a2 2 0 1 0-1 1.4l5.4 4a4.5 4.5 0 0 0-.3 1.7 4.4 4.4 0 0 0 7.7 2.9 4.4 4.4 0 0 0-2.1-6.8Zm-.8 6.4a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4Z"
            fill="#FF7A59"
          />
        </svg>
      );

    case "walmart":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#FFC220" strokeWidth="2.4" strokeLinecap="round" className={className} aria-label="Walmart">
          <path d="M12 3.2v3.6M12 17.2v3.6M4.4 7.6l3.1 1.8M16.5 14.6l3.1 1.8M19.6 7.6l-3.1 1.8M7.5 14.6l-3.1 1.8" />
        </svg>
      );
  }
}
