import { SparklesIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

/** design.md §6/§12: "✦ Tự động" on fields the machine filled; gone once the user edits. */
export function AutoBadge({ confidence, className }: { confidence?: number | null; className?: string }) {
  const percent = confidence == null ? null : Math.round(confidence * 100)
  return (
    <Badge
      variant="outline"
      className={cn("h-5 gap-0.5 border-accent-auto/40 bg-accent-auto/10 px-1.5 text-[11px] text-accent-auto", className)}
    >
      <SparklesIcon aria-hidden />
      Tự động
      {percent !== null && <span className="tabular opacity-80">· {percent}%</span>}
    </Badge>
  )
}
