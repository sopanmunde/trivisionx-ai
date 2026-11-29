import { Badge } from "@/components/ui/badge"
import { Sparkles } from "lucide-react"

export default function HomeBadge() {
  return (
    <Badge
      variant="secondary"
      className="bg-secondary text-secondary-foreground border-border"
    >
      <Sparkles className="w-3 h-3 mr-1" />
      New UI Library
    </Badge>
  )
}
