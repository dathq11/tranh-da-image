"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { NAV_ITEMS, isNavActive } from "@/components/layout/nav-items"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * Desktop navigation (design.md §3): hidden below lg, icon rail with tooltips
 * at lg/xl, expanded to 220px with labels at 2xl. Mobile uses BottomNav.
 */
export function AppSidebar() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Điều hướng chính"
      className="sticky top-topbar hidden h-[calc(100dvh-var(--spacing-topbar))] w-sidebar-rail shrink-0 flex-col gap-1 border-r bg-surface p-3 lg:flex 2xl:w-sidebar-wide"
    >
      {NAV_ITEMS.map((item) => {
        const active = isNavActive(pathname, item.href)
        const Icon = item.icon
        return (
          <Tooltip key={item.href}>
            <TooltipTrigger
              render={
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-10 items-center justify-center gap-3 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground 2xl:justify-start 2xl:px-3",
                    active && "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
                  )}
                />
              }
            >
              <Icon aria-hidden className="size-5 shrink-0" />
              <span className="sr-only 2xl:not-sr-only">{item.label}</span>
            </TooltipTrigger>
            <TooltipContent side="right" className="2xl:hidden">
              {item.label}
            </TooltipContent>
          </Tooltip>
        )
      })}
    </nav>
  )
}
