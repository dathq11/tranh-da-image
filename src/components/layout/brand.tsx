import { MountainIcon } from "lucide-react"
import Link from "next/link"

import { cn } from "@/lib/utils"

type BrandProps = {
  href?: string
  className?: string
  /** Responsive visibility of the "Stone Gallery" wordmark (e.g. `sr-only sm:not-sr-only`). */
  labelClassName?: string
}

export function Brand({ href = "/", className, labelClassName }: BrandProps) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2 rounded-md font-semibold text-foreground",
        className
      )}
    >
      <span
        aria-hidden
        className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground"
      >
        <MountainIcon className="size-4" />
      </span>
      <span className={cn("text-base whitespace-nowrap", labelClassName)}>
        Stone Gallery
      </span>
    </Link>
  )
}
