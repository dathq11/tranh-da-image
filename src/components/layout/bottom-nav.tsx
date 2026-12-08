"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { NAV_ITEMS, isNavActive } from "@/components/layout/nav-items"
import { cn } from "@/lib/utils"

/**
 * Mobile/tablet navigation (< lg). Fixed to the bottom with iOS safe-area padding.
 * Hidden on the image detail page, whose own action bar (Tải / Copy) takes this slot.
 */
export function BottomNav() {
  const pathname = usePathname()
  if (pathname.startsWith("/images/")) return null

  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface pb-safe lg:hidden"
    >
      <ul className="mx-auto grid h-bottom-nav max-w-lg grid-cols-4">
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(pathname, item.href)
          const Icon = item.icon
          return (
            <li key={item.href} className="flex">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
                  active && "text-primary hover:text-primary"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                    active && "bg-primary/10"
                  )}
                >
                  <Icon aria-hidden className="size-5" />
                </span>
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
