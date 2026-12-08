import { MountainIcon } from "lucide-react"
import Link from "next/link"

import { cn } from "@/lib/utils"

type BrandProps = {
  /** null renders the mark without a link (customer share page: no way into the app). */
  href?: string | null
  className?: string
  /** Responsive visibility of the "Stone Gallery" wordmark (e.g. `sr-only sm:not-sr-only`). */
  labelClassName?: string
}

export function Brand({ href = "/", className, labelClassName }: BrandProps) {
  const classes = cn("flex items-center gap-2 rounded-md font-semibold text-foreground", className)
  const content = (
    <>
      <span
        aria-hidden
        className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground"
      >
        <MountainIcon className="size-4" />
      </span>
      <span className={cn("text-base whitespace-nowrap", labelClassName)}>
        Stone Gallery
      </span>
    </>
  )
  if (href === null) return <span className={classes}>{content}</span>
  return (
    <Link href={href} className={classes}>
      {content}
    </Link>
  )
}
