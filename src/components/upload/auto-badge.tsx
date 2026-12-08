import { SparklesIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

/**
 * design.md §6/§12: "✦ Tự động" on fields the machine filled; gone once the user edits.
 * No percentage: staff read it as noise, not as information.
 */
export function AutoBadge({ className }: { className?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn("h-5 gap-0.5 border-accent-auto/40 bg-accent-auto/10 px-1.5 text-[11px] text-accent-auto", className)}
    >
      <SparklesIcon aria-hidden />
      Tự động
    </Badge>
  )
}
