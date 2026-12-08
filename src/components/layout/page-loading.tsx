import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

/**
 * Full-screen loading overlay for route `loading.tsx` files: a centred spinner over a dimmed page.
 * It fades in after ~200 ms, so a quick page switch shows only the skeleton beneath, never a flash.
 */
export function PageLoadingOverlay({ label = "Đang tải…", className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "animate-delayed-fade-in fixed inset-0 z-40 flex items-center justify-center bg-background/60 backdrop-blur-[2px]",
        className
      )}
    >
      <div className="flex flex-col items-center gap-3 rounded-xl border bg-surface px-6 py-5 shadow-lg">
        <Spinner aria-hidden role={undefined} aria-label={undefined} className="size-8 text-primary" />
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
      </div>
    </div>
  )
}
