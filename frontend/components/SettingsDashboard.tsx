"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  Bell,
  Camera,
  CheckCircle2,
  CreditCard,
  Key,
  Laptop,
  LayoutGrid,
  Lock,
  Mail,
  Monitor,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  Webhook,
  Zap,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { API_BASE_URL } from "@/lib/api"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { DashboardPageShell } from "@/components/ui/dashboard-blocks"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/ui/password-input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"

type SettingsTab =
  | "profile"
  | "appearance"
  | "models"
  | "security"
  | "integrations"
  | "billing"
  | "notifications"

interface ProfileState {
  firstName: string
  lastName: string
  username: string
  email: string
  avatarUrl: string
  bio: string
  timezone: string
  plan: string
  authProvider: string
  emailVerified: boolean
}

const ALLOWED_AVATAR_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
])

async function resizeAvatarToDataUrl(file: File): Promise<string> {
  if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
    throw new Error("Please select a PNG, JPG, WebP, or GIF image.")
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Image must be smaller than 10 MB.")
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error("Could not decode the selected image."))
      el.src = objectUrl
    })

    const maxSize = 256
    const side = Math.min(img.naturalWidth || maxSize, img.naturalHeight || maxSize)
    const sx = Math.max(0, ((img.naturalWidth || side) - side) / 2)
    const sy = Math.max(0, ((img.naturalHeight || side) - side) / 2)
    const targetSize = Math.min(maxSize, Math.max(128, side))

    const canvas = document.createElement("canvas")
    canvas.width = targetSize
    canvas.height = targetSize
    const ctx = canvas.getContext("2d")
    if (!ctx) {
      throw new Error("Canvas image processor is unavailable.")
    }
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize)

    let dataUrl = canvas.toDataURL("image/webp", 0.88)
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.88)
    }
    if (dataUrl.length > 320_000) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.7)
    }
    return dataUrl
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

interface StoredApiKey {
  id: string
  providerId: string
  label: string
  key: string
  isActive?: boolean
}

const DEFAULT_MODEL_SETTINGS = {
  defaultModel: "Gemini 2.5 Flash",
  temperature: "0.2",
  maxTokens: "4096",
}

const DEFAULT_NOTIFICATIONS = {
  emailAlerts: true,
  slackPush: false,
  weeklyDigest: false,
}

const TIMEZONE_OPTIONS = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
]

const PROVIDER_PRESETS = ["openai", "google", "anthropic", "groq", "mistral", "cohere"]

const BASE_MODEL_OPTIONS = [
  "Gemini 2.5 Flash",
  "Gemini 2.5 Pro",
  "GPT-4o",
  "GPT-4.1",
  "Claude Sonnet 4",
  "Claude 3.7 Sonnet",
  "Llama 3.3 70B (Groq)",
  "Mistral Large",
  "Ollama Local",
]

const TOKEN_PRESETS = ["1024", "2048", "4096", "8192", "16384"]

const THEME_MODES = [
  {
    id: "light",
    label: "Alabaster Light",
    description: "Crisp daylight surfaces with subtle zinc borders.",
    icon: Sun,
    canvasClass: "bg-zinc-50 border-zinc-200",
    barClass: "bg-zinc-200",
    accentClass: "bg-zinc-900",
  },
  {
    id: "dark",
    label: "Obsidian Dark",
    description: "Deep graphite surfaces engineered for focus.",
    icon: Moon,
    canvasClass: "bg-zinc-950 border-zinc-800",
    barClass: "bg-zinc-800",
    accentClass: "bg-zinc-100",
  },
  {
    id: "system",
    label: "System Sync",
    description: "Automatically follows your OS appearance schedule.",
    icon: Monitor,
    canvasClass: "bg-gradient-to-br from-zinc-50 via-zinc-300 to-zinc-950 border-border",
    barClass: "bg-zinc-500/50",
    accentClass: "bg-foreground",
  },
] as const

function SettingsSectionRow({
  title,
  description,
  badge,
  children,
}: {
  title: string
  description: string
  badge?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xs font-semibold tracking-tight text-foreground">{title}</h3>
          {badge ? (
            <Badge variant="outline" className="h-4.5 px-1.5 font-mono text-[9.5px] uppercase tracking-wider">
              {badge}
            </Badge>
          ) : null}
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </div>
  )
}

function SwitchOptionCard({
  id,
  icon: Icon,
  title,
  description,
  checked,
  onCheckedChange,
}: {
  id: string
  icon: LucideIcon
  title: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="relative flex w-full items-start gap-3 rounded-xl border border-input bg-card p-4 shadow-xs transition-all has-data-[state=checked]:border-foreground/20 has-data-[state=checked]:bg-muted/40">
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="order-1 mt-0.5 after:absolute after:inset-0"
        aria-describedby={`${id}-description`}
      />
      <div className="flex grow items-start gap-3">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-foreground">
          <Icon className="size-3.5" />
        </div>
        <div className="grid grow gap-0.5">
          <Label htmlFor={id} className="cursor-pointer text-xs font-semibold text-foreground leading-tight">
            {title}
          </Label>
          <p id={`${id}-description`} className="text-[11px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
    </div>
  )
}

export function SettingsDashboard({
  onNavigateToChat,
  onProfileUpdated,
}: {
  onNavigateToChat?: () => void
  onProfileUpdated?: () => void
}) {
  const { theme, setTheme } = useTheme()
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile")
  const [isSaving, setIsSaving] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement | null>(null)

  // Real Account Profile
  const [profile, setProfile] = useState<ProfileState>({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    avatarUrl: "",
    bio: "",
    timezone: "UTC",
    plan: "Free",
    authProvider: "password",
    emailVerified: false,
  })

  // Real Stored API Keys (MongoDB /brain/keys)
  const [storedKeys, setStoredKeys] = useState<StoredApiKey[]>([])
  const [newKeyProvider, setNewKeyProvider] = useState("openai")
  const [newKeyLabel, setNewKeyLabel] = useState("")
  const [newKeyValue, setNewKeyValue] = useState("")

  // Real Telemetry Totals
  const [usageStats, setUsageStats] = useState({ totalTokens: 0, totalRequests: 0, docCount: 0 })

  // Model Preferences persisted to localStorage
  const [modelSettings, setModelSettings] = useState(DEFAULT_MODEL_SETTINGS)
  const [modelSearch, setModelSearch] = useState("")

  // Real Slack/Integration Webhook Config
  const [webhooks, setWebhooks] = useState({
    slackUrl: "",
    slackChannel: "#research-reports",
    teamsUrl: "",
  })

  // Notification & UI Preferences persisted locally
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS)
  const [compactDensity, setCompactDensity] = useState(false)

  const fetchWorkspaceSettings = useCallback(async (notifyIfDemo = false) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
    if (!token || token === "demo_guest_token" || localStorage.getItem("is_demo") === "true") {
      try {
        const demoAvatar = localStorage.getItem("trivisionx_demo_avatar") || ""
        if (demoAvatar) {
          setProfile((prev) => ({ ...prev, avatarUrl: demoAvatar }))
        }
      } catch {
        // Ignore storage read errors
      }
      if (notifyIfDemo) {
        toast.info("Demo session active", {
          description: "Sign in with an account to sync profile, vault keys, and webhooks.",
        })
      }
      return
    }
    const headers = { Authorization: `Bearer ${token}` }

    const [meRes, keysRes, intRes, statsRes, docsRes] = await Promise.all([
      fetch(`${API_BASE_URL}/me`, { headers }),
      fetch(`${API_BASE_URL}/brain/keys`, { headers }),
      fetch(`${API_BASE_URL}/integrations`, { headers }),
      fetch(`${API_BASE_URL}/brain/telemetry/stats`, { headers }),
      fetch(`${API_BASE_URL}/documents`, { headers }),
    ])

    if (meRes.ok) {
      const data = await meRes.json()
      setProfile({
        firstName: data.first_name || "",
        lastName: data.last_name || "",
        username: data.username || "",
        email: data.email || "",
        avatarUrl: data.avatar_url || data.picture || "",
        bio: data.bio || "",
        timezone: data.timezone || "UTC",
        plan: data.plan || "Free",
        authProvider: data.auth_provider || "password",
        emailVerified: Boolean(data.email_verified),
      })
    }
    if (keysRes.ok) {
      const keysData = await keysRes.json()
      if (Array.isArray(keysData)) setStoredKeys(keysData)
    }
    if (intRes.ok) {
      const intData = await intRes.json()
      setWebhooks({
        slackUrl: intData?.slack?.webhookUrl || "",
        slackChannel: intData?.slack?.channelName || "#research-reports",
        teamsUrl: intData?.teams?.webhookUrl || "",
      })
      setNotifications((prev) => ({ ...prev, slackPush: Boolean(intData?.slack?.webhookUrl) }))
    }
    let totalTokens = 0
    let totalRequests = 0
    if (statsRes.ok) {
      const s = await statsRes.json()
      totalTokens = s.totalTokens ?? 0
      totalRequests = s.totalRequests ?? 0
    }
    let docCount = 0
    if (docsRes.ok) {
      const docs = await docsRes.json()
      docCount = Array.isArray(docs) ? docs.length : 0
    }
    setUsageStats({ totalTokens, totalRequests, docCount })
  }, [])

  const loadSettingsData = async () => {
    setIsRefreshing(true)
    try {
      await fetchWorkspaceSettings(true)
    } catch (err) {
      console.error("Failed loading workspace settings", err)
      toast.error("Could not refresh workspace settings")
    } finally {
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      await Promise.resolve()
      if (!active) return
      try {
        const savedPrefs = localStorage.getItem("trivisionx_ui_prefs")
        if (savedPrefs) {
          const p = JSON.parse(savedPrefs)
          if (typeof p.compactDensity === "boolean") setCompactDensity(p.compactDensity)
          if (p.modelSettings) setModelSettings(p.modelSettings)
          if (p.notifications) setNotifications(p.notifications)
        }
      } catch {
        // Ignore malformed local preferences
      }
      try {
        await fetchWorkspaceSettings(false)
      } catch (err) {
        console.error("Failed loading workspace settings", err)
      }
    })()

    return () => {
      active = false
    }
  }, [fetchWorkspaceSettings])

  const handleAddKey = async () => {
    const token = localStorage.getItem("token")
    if (!token || token === "demo_guest_token") {
      toast.error("Sign in to add API keys.")
      return
    }
    if (!newKeyLabel.trim() || !newKeyValue.trim()) {
      toast.error("Please provide both a label and API key.")
      return
    }
    try {
      const res = await fetch(`${API_BASE_URL}/brain/keys`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          providerId: newKeyProvider,
          label: newKeyLabel.trim(),
          key: newKeyValue.trim(),
          isActive: true,
        }),
      })
      if (!res.ok) throw new Error("Failed to save API key")
      const created = await res.json()
      setStoredKeys((prev) => [...prev, created])
      setNewKeyLabel("")
      setNewKeyValue("")
      toast.success("Encrypted API key saved")
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed to save key"
      toast.error(message)
    }
  }

  const handleDeleteKey = async (id: string) => {
    const token = localStorage.getItem("token")
    if (!token || token === "demo_guest_token") return
    try {
      const res = await fetch(`${API_BASE_URL}/brain/keys/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        setStoredKeys((prev) => prev.filter((k) => k.id !== id))
        toast.success("API key removed")
      }
    } catch {
      toast.error("Failed to remove API key")
    }
  }

  const notifyProfileSynced = () => {
    onProfileUpdated?.()
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("user-profile-updated"))
    }
  }

  const persistAvatarUrl = async (nextAvatarUrl: string) => {
    const previousAvatar = profile.avatarUrl
    setProfile((prev) => ({ ...prev, avatarUrl: nextAvatarUrl }))

    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
    const isDemo =
      !token || token === "demo_guest_token" || localStorage.getItem("is_demo") === "true"

    if (isDemo) {
      try {
        if (nextAvatarUrl) {
          localStorage.setItem("trivisionx_demo_avatar", nextAvatarUrl)
        } else {
          localStorage.removeItem("trivisionx_demo_avatar")
        }
      } catch {
        // Ignore storage errors
      }
      notifyProfileSynced()
      toast.success(nextAvatarUrl ? "Profile picture updated locally" : "Profile picture removed")
      return
    }

    setIsUploadingAvatar(true)
    try {
      const res = await fetch(`${API_BASE_URL}/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ avatar_url: nextAvatarUrl }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || "Failed to save profile picture")
      }
      notifyProfileSynced()
      toast.success(nextAvatarUrl ? "Profile picture updated" : "Profile picture removed")
    } catch (err: unknown) {
      setProfile((prev) => ({ ...prev, avatarUrl: previousAvatar }))
      const message = err instanceof Error ? err.message : "Failed to save profile picture"
      toast.error(message)
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setIsUploadingAvatar(true)
    try {
      const dataUrl = await resizeAvatarToDataUrl(file)
      await persistAvatarUrl(dataUrl)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not process image"
      toast.error(message)
      setIsUploadingAvatar(false)
    }
  }

  const handleRemoveAvatar = async () => {
    await persistAvatarUrl("")
  }

  const handleSaveSettings = async () => {
    const token = localStorage.getItem("token")
    if (!token || token === "demo_guest_token") {
      toast.error("Sign in to persist account settings.")
      return
    }
    setIsSaving(true)
    try {
      const profileRes = await fetch(`${API_BASE_URL}/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          first_name: profile.firstName,
          last_name: profile.lastName,
          username: profile.username || undefined,
          avatar_url: profile.avatarUrl,
          bio: profile.bio,
          timezone: profile.timezone,
        }),
      })
      if (!profileRes.ok) {
        const err = await profileRes.json().catch(() => ({}))
        throw new Error(err.detail || "Failed to update profile")
      }

      if (webhooks.slackUrl && !webhooks.slackUrl.includes("â€¢")) {
        await fetch(`${API_BASE_URL}/integrations/slack`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            webhookUrl: webhooks.slackUrl,
            channelName: webhooks.slackChannel || "#research-reports",
          }),
        })
      }

      try {
        localStorage.setItem(
          "trivisionx_ui_prefs",
          JSON.stringify({ compactDensity, modelSettings, notifications })
        )
      } catch {
        // Ignore storage write errors
      }

      notifyProfileSynced()
      toast.success("Settings saved to your account", {
        description: "Profile, preferences, and integrations have been updated.",
      })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save settings"
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleResetLocalPrefs = () => {
    setCompactDensity(false)
    setModelSettings(DEFAULT_MODEL_SETTINGS)
    setNotifications({
      ...DEFAULT_NOTIFICATIONS,
      slackPush: Boolean(webhooks.slackUrl),
    })
    setTheme("system")
    try {
      localStorage.removeItem("trivisionx_ui_prefs")
    } catch {
      // Ignore storage access errors
    }
    toast.success("Local workspace preferences reset to defaults")
  }

  const availableTimezones = useMemo(() => {
    if (!profile.timezone || TIMEZONE_OPTIONS.includes(profile.timezone)) {
      return TIMEZONE_OPTIONS
    }
    return [profile.timezone, ...TIMEZONE_OPTIONS]
  }, [profile.timezone])

  const availableModels = useMemo(() => {
    const items = [...BASE_MODEL_OPTIONS]
    if (modelSettings.defaultModel && !items.includes(modelSettings.defaultModel)) {
      items.unshift(modelSettings.defaultModel)
    }
    const q = modelSearch.trim()
    if (q && !items.some((m) => m.toLowerCase() === q.toLowerCase())) {
      items.push(q)
    }
    return items
  }, [modelSettings.defaultModel, modelSearch])

  const parsedTemperature = useMemo(() => {
    const n = Number.parseFloat(modelSettings.temperature)
    if (Number.isNaN(n)) return 0.2
    return Math.min(2, Math.max(0, n))
  }, [modelSettings.temperature])

  const parsedMaxTokens = useMemo(() => {
    const n = Number.parseInt(modelSettings.maxTokens, 10)
    if (Number.isNaN(n)) return 4096
    return Math.min(16384, Math.max(256, n))
  }, [modelSettings.maxTokens])

  const temperatureTone =
    parsedTemperature <= 0.3
      ? "Deterministic"
      : parsedTemperature <= 0.8
        ? "Balanced"
        : "Exploratory"

  const displayName =
    [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim() ||
    profile.username ||
    "TriVisionX Member"

  const initials = useMemo(() => {
    const first = profile.firstName?.[0] || profile.username?.[0] || "T"
    const second = profile.lastName?.[0] || profile.username?.[1] || "X"
    return `${first}${second}`.toUpperCase()
  }, [profile.firstName, profile.lastName, profile.username])

  const navItems: {
    id: SettingsTab
    label: string
    icon: LucideIcon
    badge?: string
  }[] = [
    { id: "profile", label: "Profile & Account", icon: User },
    { id: "appearance", label: "Appearance", icon: Palette },
    {
      id: "models",
      label: "API Keys & Models",
      icon: Key,
      badge: String(storedKeys.length),
    },
    {
      id: "security",
      label: "Security & Session",
      icon: Shield,
      badge: profile.emailVerified ? "Verified" : undefined,
    },
    {
      id: "integrations",
      label: "Webhooks & Connectors",
      icon: Zap,
      badge: webhooks.slackUrl || webhooks.teamsUrl ? "On" : undefined,
    },
    { id: "billing", label: "Plan & Usage", icon: CreditCard, badge: profile.plan },
    { id: "notifications", label: "Notifications", icon: Bell },
  ]


  return (
    <DashboardPageShell>
      {/* â”€â”€ Slim Page Header â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <div className="flex shrink-0 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          {onNavigateToChat && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onNavigateToChat}
              className="-ml-2 h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Assistant
            </Button>
          )}
          <span className="text-muted-foreground/40 select-none">Â·</span>
          <div className="flex items-center gap-1.5">
            <Shield className="size-3 text-muted-foreground" />
            <span className="text-xs font-semibold tracking-tight text-foreground">Workspace Settings</span>
            <Badge variant="outline" className="font-mono text-[9px] uppercase tracking-wider px-1.5">v2.6</Badge>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={loadSettingsData}
            disabled={isRefreshing}
          >
            <RefreshCw className={cn("size-3.5", isRefreshing && "animate-spin")} />
            Sync
          </Button>
          <Button
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleSaveSettings}
            disabled={isSaving}
          >
            <Save className="size-3.5" />
            {isSaving ? "Savingâ€¦" : "Save All"}
          </Button>
        </div>
      </div>


      {/* â”€â”€ Main Two-Column Layout â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as SettingsTab)}
        orientation="vertical"
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
      >
        {/* â”€â”€ LEFT SIDEBAR â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <aside className="space-y-3 lg:col-span-3 lg:sticky lg:top-6">
          {/* Profile Hero Card */}
          <Card className="overflow-hidden p-0 shadow-none border-border">
            {/* Cover gradient */}
            <div className="relative h-[68px] overflow-hidden bg-gradient-to-br from-muted via-muted/60 to-muted/20">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_15%_50%,hsl(var(--foreground)/0.07),transparent)]" />
              <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />
            </div>
            {/* Identity */}
            <div className="px-4 pb-4">
              <div className="-mt-7 mb-3 flex items-end justify-between">
                <div className="relative">
                  <Avatar className="size-14 border-2 border-card ring-1 ring-border shadow-sm">
                    {profile.avatarUrl && (
                      <AvatarImage src={profile.avatarUrl} alt={displayName} className="object-cover" />
                    )}
                    <AvatarFallback className="bg-muted font-mono text-sm font-bold text-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={isUploadingAvatar}
                    title="Change photo"
                    aria-label="Change profile picture"
                    className="absolute -bottom-0.5 -right-0.5 flex size-5 cursor-pointer items-center justify-center rounded-full border border-border bg-card shadow-xs hover:bg-muted transition-colors disabled:opacity-50"
                  >
                    <Camera className="size-2.5 text-foreground" />
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarFileChange}
                    className="hidden"
                    aria-label="Choose profile picture file"
                  />
                </div>
                <Badge variant="outline" className="font-mono text-[9.5px] uppercase tracking-wider mb-1 capitalize">
                  {profile.plan}
                </Badge>
              </div>
              <div className="space-y-0.5">
                <p className="truncate text-[13px] font-semibold tracking-tight text-foreground leading-tight">
                  {displayName}
                </p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {profile.email || "workspace@trivisionx.ai"}
                </p>
              </div>
              {profile.emailVerified && (
                <div className="mt-2.5">
                  <Badge variant="secondary" className="h-4.5 px-1.5 font-mono text-[9px] uppercase tracking-wide">
                    âœ“ Verified
                  </Badge>
                </div>
              )}
            </div>
          </Card>

          {/* Nav groups */}
          <Card className="shadow-none border-border p-1.5">
            <TabsList className="flex h-auto w-full flex-col gap-0.5 bg-transparent p-0">
              {/* Account group */}
              <div className="px-2.5 pb-1 pt-2">
                <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground/70">Account</span>
              </div>
              {navItems.slice(0, 2).map((item) => {
                const Icon = item.icon
                const isActive = activeTab === item.id
                return (
                  <TabsTrigger
                    key={item.id}
                    value={item.id}
                    className="relative h-8 w-full cursor-pointer justify-start gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"
                  >
                    {isActive && (
                      <motion.span
                        layoutId="settings-active-nav-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-primary shadow-xs"
                      />
                    )}
                    <Icon className="relative z-10 size-3.5 shrink-0" />
                    <span className="relative z-10 flex-1 truncate text-left">{item.label}</span>
                    {item.badge ? (
                      <Badge
                        variant={isActive ? "secondary" : "outline"}
                        className="relative z-10 ml-auto h-4 min-w-4 px-1 font-mono text-[9px] tabular-nums"
                      >
                        {item.badge}
                      </Badge>
                    ) : null}
                  </TabsTrigger>
                )
              })}

              <Separator className="my-1" />
              <div className="px-2.5 pb-1 pt-1">
                <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground/70">Workspace</span>
              </div>
              {navItems.slice(2, 5).map((item) => {
                const Icon = item.icon
                const isActive = activeTab === item.id
                return (
                  <TabsTrigger
                    key={item.id}
                    value={item.id}
                    className="relative h-8 w-full cursor-pointer justify-start gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"
                  >
                    {isActive && (
                      <motion.span
                        layoutId="settings-active-nav-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-primary shadow-xs"
                      />
                    )}
                    <Icon className="relative z-10 size-3.5 shrink-0" />
                    <span className="relative z-10 flex-1 truncate text-left">{item.label}</span>
                    {item.badge ? (
                      <Badge
                        variant={isActive ? "secondary" : "outline"}
                        className="relative z-10 ml-auto h-4 min-w-4 px-1 font-mono text-[9px] tabular-nums"
                      >
                        {item.badge}
                      </Badge>
                    ) : null}
                  </TabsTrigger>
                )
              })}

              <Separator className="my-1" />
              <div className="px-2.5 pb-1 pt-1">
                <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground/70">Resources</span>
              </div>
              {navItems.slice(5).map((item) => {
                const Icon = item.icon
                const isActive = activeTab === item.id
                return (
                  <TabsTrigger
                    key={item.id}
                    value={item.id}
                    className="relative h-8 w-full cursor-pointer justify-start gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"
                  >
                    {isActive && (
                      <motion.span
                        layoutId="settings-active-nav-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-primary shadow-xs"
                      />
                    )}
                    <Icon className="relative z-10 size-3.5 shrink-0" />
                    <span className="relative z-10 flex-1 truncate text-left">{item.label}</span>
                    {item.badge ? (
                      <Badge
                        variant={isActive ? "secondary" : "outline"}
                        className="relative z-10 ml-auto h-4 min-w-4 px-1 font-mono text-[9px] tabular-nums"
                      >
                        {item.badge}
                      </Badge>
                    ) : null}
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </Card>

          {/* Vault note */}
          <div className="hidden rounded-xl border border-border/60 bg-muted/20 p-3.5 lg:block">
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <Lock className="size-3 shrink-0 text-muted-foreground" />
              Fernet Vault &amp; Sync Active
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Provider keys encrypt on submission. Profile &amp; webhook edits persist on save.
            </p>
          </div>
        </aside>

        {/* â”€â”€ RIGHT CONTENT PANELS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div className="w-full min-w-0 lg:col-span-9">

          {/* 1. Profile & Account */}
          <TabsContent value="profile" className="mt-0 focus-visible:outline-none">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <Card className="border-border shadow-none">
                <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-sm font-semibold tracking-tight text-foreground">
                        Profile &amp; Account Identity
                      </CardTitle>
                      <CardDescription className="mt-0.5 text-[11px] leading-relaxed">
                        Public workspace metadata and regional defaults synced with your account.
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="font-mono text-[10px]">PUT /me</Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-7 pt-6">
                  <SettingsSectionRow
                    title="Workspace Identity"
                    description="Upload a custom profile picture, manage your verified handle, and inspect account status."
                    badge={profile.plan}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <div className="relative shrink-0">
                        <Avatar className="size-20 border border-border shadow-sm">
                          {profile.avatarUrl && (
                            <AvatarImage src={profile.avatarUrl} alt={displayName} className="object-cover" />
                          )}
                          <AvatarFallback className="bg-muted font-mono text-xl font-bold text-foreground">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <button
                          type="button"
                          onClick={() => avatarInputRef.current?.click()}
                          disabled={isUploadingAvatar}
                          title="Upload profile picture"
                          aria-label="Upload profile picture"
                          className="absolute -bottom-1 -right-1 flex size-6 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground shadow-xs transition-colors hover:bg-muted disabled:opacity-50"
                        >
                          <Camera className="size-3" />
                        </button>
                      </div>
                      <div className="flex flex-1 flex-col gap-3">
                        <div>
                          <div className="mb-1 flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold tracking-tight text-foreground">{displayName}</p>
                            <Badge variant="outline" className="h-5 px-1.5 font-mono text-[10px]">
                              {profile.emailVerified ? "Verified" : "Standard"}
                            </Badge>
                            <Badge variant="secondary" className="h-5 px-1.5 font-mono text-[10px] capitalize">
                              {profile.authProvider} auth
                            </Badge>
                          </div>
                          <p className="font-mono text-xs text-muted-foreground">{profile.email || "No email associated"}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">PNG, JPG, WebP, or GIF Â· Auto-cropped to 256Ã—256px</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <input
                            ref={avatarInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={handleAvatarFileChange}
                            className="hidden"
                            aria-label="Choose profile picture file"
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => avatarInputRef.current?.click()}
                            disabled={isUploadingAvatar}
                            className="h-8 gap-1.5 text-xs"
                          >
                            <Upload className="size-3.5" />
                            {isUploadingAvatar ? "Uploading..." : profile.avatarUrl ? "Change Photo" : "Upload Photo"}
                          </Button>
                          {profile.avatarUrl && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={handleRemoveAvatar}
                              disabled={isUploadingAvatar}
                              className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" />
                              Remove
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </SettingsSectionRow>

                  <Separator />

                  <SettingsSectionRow
                    title="Personal Information"
                    description="Name, handle, workspace bio, and preferred IANA timezone for scheduled runs."
                  >
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="firstName" className="text-xs font-medium">First Name</Label>
                          <Input
                            id="firstName"
                            value={profile.firstName}
                            onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                            placeholder="Alex"
                            className="h-9 text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lastName" className="text-xs font-medium">Last Name</Label>
                          <Input
                            id="lastName"
                            value={profile.lastName}
                            onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                            placeholder="Rivera"
                            className="h-9 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="username" className="text-xs font-medium">Username Handle</Label>
                          <Input
                            id="username"
                            value={profile.username}
                            onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                            placeholder="alex_research"
                            className="h-9 font-mono text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="email" className="text-xs font-medium">Email Address</Label>
                          <Input
                            id="email"
                            value={profile.email}
                            disabled
                            className="h-9 bg-muted/50 text-sm text-muted-foreground"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="bio" className="text-xs font-medium">Workspace Bio &amp; Research Focus</Label>
                        <Textarea
                          id="bio"
                          value={profile.bio}
                          onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                          placeholder="Research analyst orchestrating LangGraph multi-agent synthesis..."
                          className="min-h-[80px] resize-none text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="timezone" className="text-xs font-medium">Timezone</Label>
                        <Select
                          value={profile.timezone || "UTC"}
                          onValueChange={(value) => setProfile({ ...profile, timezone: value })}
                        >
                          <SelectTrigger id="timezone" className="h-9 w-full font-mono text-sm">
                            <SelectValue placeholder="Select timezone" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableTimezones.map((tz) => (
                              <SelectItem key={tz} value={tz} className="font-mono text-sm">
                                {tz}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </SettingsSectionRow>
                </CardContent>

                <CardFooter className="justify-between border-t border-border/60 bg-muted/15 py-3.5">
                  <span className="text-[11px] text-muted-foreground">Changes sync across active sessions after saving.</span>
                  <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={handleSaveSettings} disabled={isSaving}>
                    <Save className="size-3.5" />
                    Save Profile
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          </TabsContent>

          {/* 2. Appearance */}
          <TabsContent value="appearance" className="mt-0 focus-visible:outline-none">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <Card className="border-border bg-card shadow-none">
                <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
                  <CardTitle className="text-sm font-semibold tracking-tight">Appearance &amp; Interface Density</CardTitle>
                  <CardDescription className="mt-0.5 text-[11px] leading-relaxed">
                    Switch between Obsidian Dark, Alabaster Light, and compact workspace layout density.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-8 pt-6">
                  <SettingsSectionRow
                    title="Color Theme Mode"
                    description="Applies immediately across the studio shell, dashboards, and command palettes."
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {THEME_MODES.map((t) => {
                        const Icon = t.icon
                        const active = (theme || "system") === t.id
                        return (
                          <button
                            key={t.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setTheme(t.id)}
                            className={cn(
                              "group flex cursor-pointer flex-col rounded-xl border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              active
                                ? "border-primary bg-muted/50 ring-1 ring-primary/30"
                                : "border-border bg-card hover:bg-muted/30"
                            )}
                          >
                            <div className={cn("mb-3 h-16 w-full overflow-hidden rounded-lg border p-2", t.canvasClass)}>
                              <div className="flex items-center justify-between">
                                <div className="flex gap-1">
                                  <span className={cn("size-1.5 rounded-full", t.barClass)} />
                                  <span className={cn("size-1.5 rounded-full", t.barClass)} />
                                </div>
                                <span className={cn("h-1.5 w-6 rounded-full", t.accentClass)} />
                              </div>
                              <div className={cn("mt-2.5 h-2 w-3/4 rounded", t.barClass)} />
                              <div className={cn("mt-1.5 h-2 w-1/2 rounded", t.barClass)} />
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <Icon className="size-3.5 text-foreground" />
                                <span className="text-xs font-semibold text-foreground">{t.label}</span>
                              </div>
                              {active && <CheckCircle2 className="size-3.5 text-foreground" />}
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{t.description}</p>
                          </button>
                        )
                      })}
                    </div>
                  </SettingsSectionRow>

                  <Separator />

                  <SettingsSectionRow
                    title="Interface Density"
                    description="Optimize row spacing and container padding for high-density monitoring."
                    badge={compactDensity ? "Compact" : "Default"}
                  >
                    <SwitchOptionCard
                      id="compact-density"
                      icon={LayoutGrid}
                      title="Compact Workspace Mode"
                      description="Reduces padding around assistant panels, tables, and multi-agent timeline cards."
                      checked={compactDensity}
                      onCheckedChange={setCompactDensity}
                    />
                  </SettingsSectionRow>
                </CardContent>

                <CardFooter className="justify-end border-t border-border/60 bg-muted/15 py-3.5">
                  <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={handleSaveSettings} disabled={isSaving}>
                    <Save className="size-3.5" />
                    Save Appearance
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          </TabsContent>

          {/* 3. API Keys & Models */}
          <TabsContent value="models" className="mt-0 focus-visible:outline-none">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <Card className="border-border bg-card shadow-none">
                <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-sm font-semibold tracking-tight">BYOK Keys &amp; Inference Defaults</CardTitle>
                      <CardDescription className="mt-0.5 text-[11px] leading-relaxed">
                        Fernet-encrypted credentials stored per workspace alongside default sampling bounds.
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="font-mono text-[10px]">/brain/keys</Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-8 pt-6">
                  <SettingsSectionRow
                    title="Encrypted BYOK Vault"
                    description="Stored keys override environment defaults for matching model providers."
                    badge={`${storedKeys.length} keys`}
                  >
                    <div className="space-y-3">
                      {storedKeys.length > 0 ? (
                        <div className="space-y-2">
                          {storedKeys.map((k) => (
                            <div
                              key={k.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <Badge variant="secondary" className="h-6 shrink-0 border border-border font-mono text-[10px] uppercase">
                                  {k.providerId}
                                </Badge>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-foreground">{k.label}</p>
                                  <p className="truncate font-mono text-[11px] text-muted-foreground">{k.key}</p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <Badge variant="outline" className="h-5 px-1.5 font-mono text-[10px]">
                                  {k.isActive === false ? "Paused" : "Active"}
                                </Badge>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Delete ${k.label} key`}
                                  className="size-8 text-muted-foreground hover:text-destructive"
                                  onClick={() => handleDeleteKey(k.id)}
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
                          <div className="mb-2.5 flex size-10 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground">
                            <Key className="size-4" />
                          </div>
                          <p className="text-xs font-semibold text-foreground">No custom API keys in vault</p>
                          <p className="mt-1 max-w-sm text-[11px] text-muted-foreground">
                            Add a provider key below to override backend default environment credentials.
                          </p>
                        </div>
                      )}

                      <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-foreground">Add Encrypted Key</span>
                          <div className="flex flex-wrap gap-1">
                            {PROVIDER_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setNewKeyProvider(preset)}
                                className={cn(
                                  "cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors",
                                  newKeyProvider.toLowerCase() === preset
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                          <Input
                            value={newKeyProvider}
                            onChange={(e) => setNewKeyProvider(e.target.value)}
                            placeholder="Provider (openai, google...)"
                            className="h-9 font-mono text-xs sm:col-span-3"
                          />
                          <Input
                            value={newKeyLabel}
                            onChange={(e) => setNewKeyLabel(e.target.value)}
                            placeholder="Key label"
                            className="h-9 text-xs sm:col-span-3"
                          />
                          <PasswordInput
                            value={newKeyValue}
                            onChange={(e) => setNewKeyValue(e.target.value)}
                            placeholder="Paste secret key..."
                            groupClassName="h-9 sm:col-span-4"
                            className="font-mono text-xs"
                          />
                          <Button size="sm" className="h-9 gap-1.5 text-xs sm:col-span-2" onClick={handleAddKey}>
                            <Plus className="size-3.5" /> Add
                          </Button>
                        </div>
                      </div>
                    </div>
                  </SettingsSectionRow>

                  <Separator />

                  <SettingsSectionRow
                    title="Model Defaults &amp; Sampling"
                    description="Default model label, sampling temperature, and output token ceiling persisted locally."
                  >
                    <div className="space-y-5">
                      <div className="space-y-1.5">
                        <Label htmlFor="defaultModel" className="text-xs font-medium">Preferred Default Model</Label>
                        <Combobox
                          items={availableModels}
                          value={modelSettings.defaultModel}
                          onInputValueChange={(val) => setModelSearch(val)}
                          onValueChange={(val) => {
                            if (val) {
                              setModelSettings((prev) => ({ ...prev, defaultModel: val }))
                              setModelSearch("")
                            }
                          }}
                        >
                          <ComboboxInput
                            id="defaultModel"
                            placeholder="Search or enter model name..."
                            showClear={false}
                            className="h-9 w-full font-mono text-xs"
                          />
                          <ComboboxContent>
                            <ComboboxEmpty>No matching models found.</ComboboxEmpty>
                            <ComboboxList>
                              {(item: string) => (
                                <ComboboxItem key={item} value={item} className="font-mono text-xs">
                                  <Sparkles className="size-3.5 text-muted-foreground" />
                                  <span>{item}</span>
                                </ComboboxItem>
                              )}
                            </ComboboxList>
                          </ComboboxContent>
                        </Combobox>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-3 rounded-xl border border-border bg-muted/25 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <Label htmlFor="temp" className="text-xs font-medium">Temperature</Label>
                            <Badge variant="outline" className="font-mono text-[10px] tabular-nums">
                              {parsedTemperature.toFixed(1)} Â· {temperatureTone}
                            </Badge>
                          </div>
                          <Slider
                            min={0}
                            max={2}
                            step={0.1}
                            value={[parsedTemperature]}
                            onValueChange={([v]) =>
                              setModelSettings((prev) => ({ ...prev, temperature: v.toFixed(1) }))
                            }
                          />
                          <Input
                            id="temp"
                            type="number"
                            min="0"
                            max="2"
                            step="0.1"
                            value={modelSettings.temperature}
                            onChange={(e) => setModelSettings({ ...modelSettings, temperature: e.target.value })}
                            className="h-8 font-mono text-xs"
                          />
                        </div>

                        <div className="space-y-3 rounded-xl border border-border bg-muted/25 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <Label htmlFor="maxTokens" className="text-xs font-medium">Max Tokens Limit</Label>
                            <Badge variant="outline" className="font-mono text-[10px] tabular-nums">
                              {parsedMaxTokens.toLocaleString()} tok
                            </Badge>
                          </div>
                          <Slider
                            min={256}
                            max={16384}
                            step={256}
                            value={[parsedMaxTokens]}
                            onValueChange={([v]) =>
                              setModelSettings((prev) => ({ ...prev, maxTokens: String(v) }))
                            }
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            {TOKEN_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setModelSettings((prev) => ({ ...prev, maxTokens: preset }))}
                                className={cn(
                                  "cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] tabular-nums transition-colors",
                                  modelSettings.maxTokens === preset
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {preset}
                              </button>
                            ))}
                            <Input
                              id="maxTokens"
                              value={modelSettings.maxTokens}
                              onChange={(e) => setModelSettings({ ...modelSettings, maxTokens: e.target.value })}
                              className="ml-auto h-7 w-20 font-mono text-[11px]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </SettingsSectionRow>
                </CardContent>

                <CardFooter className="justify-end border-t border-border/60 bg-muted/15 py-3.5">
                  <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={handleSaveSettings} disabled={isSaving}>
                    <Save className="size-3.5" />
                    Save Preferences
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          </TabsContent>

          {/* 4. Security & Session */}
          <TabsContent value="security" className="mt-0 focus-visible:outline-none">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <Card className="border-border bg-card shadow-none">
                <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
                  <CardTitle className="text-sm font-semibold tracking-tight">Security &amp; Session Posture</CardTitle>
                  <CardDescription className="mt-0.5 text-[11px] leading-relaxed">
                    Account verification state, active browser session details, and local preference controls.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-8 pt-6">
                  <SettingsSectionRow
                    title="Authentication Method"
                    description="Identity provider and email verification state enforced at sign-in."
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                          <Shield className="size-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-foreground">Authentication Provider</h4>
                          <p className="text-[11px] capitalize text-muted-foreground">{profile.authProvider} sign-in</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="font-mono text-xs">
                        {profile.emailVerified ? "Verified Email" : "Unverified Email"}
                      </Badge>
                    </div>
                  </SettingsSectionRow>

                  <Separator />

                  <SettingsSectionRow
                    title="Active Browser Session"
                    description="Current workstation JWT token scope used by dashboard and assistant requests."
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                          <Laptop className="size-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-foreground">Current Browser Session</h4>
                          <p className="text-[11px] text-muted-foreground">Authenticated locally via stored JWT session token</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="border border-border font-mono text-[10px]">Active Session</Badge>
                    </div>
                  </SettingsSectionRow>

                  <Separator />

                  <SettingsSectionRow
                    title="Local Cache Reset"
                    description="Restore local theme, density, and sampling defaults without modifying server data."
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-muted/20 p-4">
                      <div>
                        <h4 className="text-xs font-semibold text-foreground">Reset Local UI Preferences</h4>
                        <p className="text-[11px] text-muted-foreground">Clears saved preferences stored in local browser storage only.</p>
                      </div>
                      <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={handleResetLocalPrefs}>
                        <RotateCcw className="size-3.5" />
                        Reset Local Prefs
                      </Button>
                    </div>
                  </SettingsSectionRow>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* 5. Integrations & Webhooks */}
          <TabsContent value="integrations" className="mt-0 focus-visible:outline-none">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <Card className="border-border bg-card shadow-none">
                <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-sm font-semibold tracking-tight">Webhooks &amp; Outbound Connectors</CardTitle>
                      <CardDescription className="mt-0.5 text-[11px] leading-relaxed">
                        Outbound webhook targets used by Research Reports and automation triggers.
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="font-mono text-[10px]">/integrations</Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-8 pt-6">
                  <SettingsSectionRow
                    title="Slack Outbound Webhook"
                    description="Masked values indicate an existing encrypted webhook URL stored on the server."
                    badge={webhooks.slackUrl ? "Configured" : "Not Set"}
                  >
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="slackUrl" className="text-xs font-medium">Slack Incoming Webhook URL</Label>
                        <PasswordInput
                          id="slackUrl"
                          value={webhooks.slackUrl}
                          onChange={(e) => setWebhooks({ ...webhooks, slackUrl: e.target.value })}
                          placeholder="https://hooks.slack.com/services/..."
                          groupClassName="h-9"
                          className="font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="slackChannel" className="text-xs font-medium">Default Slack Channel</Label>
                        <Input
                          id="slackChannel"
                          value={webhooks.slackChannel}
                          onChange={(e) => setWebhooks({ ...webhooks, slackChannel: e.target.value })}
                          placeholder="#research-reports"
                          className="h-9 font-mono text-xs"
                        />
                      </div>
                    </div>
                  </SettingsSectionRow>

                  <Separator />

                  <SettingsSectionRow
                    title="Connected Targets"
                    description="Live summary of configured webhook destinations synced from your workspace."
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3.5">
                        <div className="flex items-center gap-2.5">
                          <Webhook className="size-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs font-semibold text-foreground">Slack Webhook</p>
                            <p className="font-mono text-[10px] text-muted-foreground">{webhooks.slackChannel || "#research-reports"}</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {webhooks.slackUrl ? "Configured" : "Not Set"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3.5">
                        <div className="flex items-center gap-2.5">
                          <Zap className="size-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs font-semibold text-foreground">Microsoft Teams</p>
                            <p className="font-mono text-[10px] text-muted-foreground">Connector endpoint</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {webhooks.teamsUrl ? "Configured" : "Not Set"}
                        </Badge>
                      </div>
                    </div>
                  </SettingsSectionRow>
                </CardContent>

                <CardFooter className="justify-end border-t border-border/60 bg-muted/15 py-3.5">
                  <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={handleSaveSettings} disabled={isSaving}>
                    <Save className="size-3.5" />
                    Save Integration
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          </TabsContent>

          {/* 6. Billing & Plan */}
          <TabsContent value="billing" className="mt-0 focus-visible:outline-none">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <Card className="border-border bg-card shadow-none">
                <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
                  <CardTitle className="text-sm font-semibold tracking-tight">Plan &amp; Metered Workspace Usage</CardTitle>
                  <CardDescription className="mt-0.5 text-[11px] leading-relaxed">
                    Live totals aggregated from your MongoDB telemetry log and RAG document index.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-8 pt-6">
                  <SettingsSectionRow
                    title="Current Subscription"
                    description="Active workspace entitlement and BYOK execution tier."
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/20 bg-muted/30 p-5">
                      <div className="space-y-1">
                        <Badge variant="default" className="font-mono text-[10px] uppercase">{profile.plan} Plan</Badge>
                        <h3 className="pt-1 text-base font-bold text-foreground">BYOK Workspace</h3>
                        <p className="text-xs text-muted-foreground">
                          Bring your own provider API keys or manage tier limits on the pricing page.
                        </p>
                      </div>
                      <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                        <Link href="/pricing">View Plans</Link>
                      </Button>
                    </div>
                  </SettingsSectionRow>

                  <Separator />

                  <SettingsSectionRow
                    title="Metered Telemetry"
                    description="Cumulative request, token, and indexed knowledge volume."
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {[
                        { label: "Cumulative Tokens", value: usageStats.totalTokens.toLocaleString() },
                        { label: "Logged API Calls", value: usageStats.totalRequests.toLocaleString() },
                        { label: "Indexed Documents", value: usageStats.docCount.toLocaleString() },
                      ].map((stat) => (
                        <div key={stat.label} className="rounded-xl border border-border bg-muted/30 p-4">
                          <span className="block font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                            {stat.label}
                          </span>
                          <span className="mt-1.5 block font-mono text-xl font-bold tabular-nums text-foreground">
                            {stat.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </SettingsSectionRow>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* 7. Notifications */}
          <TabsContent value="notifications" className="mt-0 focus-visible:outline-none">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <Card className="border-border bg-card shadow-none">
                <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
                  <CardTitle className="text-sm font-semibold tracking-tight">Notification Preferences</CardTitle>
                  <CardDescription className="mt-0.5 text-[11px] leading-relaxed">
                    Configure automated workspace reminders, digest cadence, and Slack dispatch status.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-8 pt-6">
                  <SettingsSectionRow
                    title="Alerts &amp; Digests"
                    description="Toggle event reminders and summary digests saved with your preferences."
                  >
                    <div className="space-y-3">
                      <SwitchOptionCard
                        id="notify-email-alerts"
                        icon={Mail}
                        title="Calendar Email Reminders"
                        description="Dispatch scheduled event reminders when configured per calendar item."
                        checked={notifications.emailAlerts}
                        onCheckedChange={(c) => setNotifications({ ...notifications, emailAlerts: c })}
                      />
                      <SwitchOptionCard
                        id="notify-weekly-digest"
                        icon={Bell}
                        title="Weekly Research Digest"
                        description="Receive a periodic rollup of multi-agent runs, citations audited, and saved notes."
                        checked={notifications.weeklyDigest}
                        onCheckedChange={(c) => setNotifications({ ...notifications, weeklyDigest: c })}
                      />
                    </div>
                  </SettingsSectionRow>

                  <Separator />

                  <SettingsSectionRow
                    title="Webhook Push Status"
                    description="Reflects whether a live Slack Incoming Webhook URL is linked to your account."
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                          <Webhook className="size-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-foreground">Slack Webhook Connected</h4>
                          <p className="text-[11px] text-muted-foreground">
                            Status reflects whether a Slack Incoming Webhook URL is configured.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-xs">
                          {webhooks.slackUrl ? "Configured" : "Not Set"}
                        </Badge>
                        <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setActiveTab("integrations")}>
                          Configure
                        </Button>
                      </div>
                    </div>
                  </SettingsSectionRow>
                </CardContent>

                <CardFooter className="justify-end border-t border-border/60 bg-muted/15 py-3.5">
                  <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={handleSaveSettings} disabled={isSaving}>
                    <Save className="size-3.5" />
                    Save Notifications
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          </TabsContent>
        </div>
      </Tabs>
    </DashboardPageShell>
  )
}
