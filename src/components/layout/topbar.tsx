import { PlusIcon } from "lucide-react"
import Link from "next/link"

import { Brand } from "@/components/layout/brand"
import { SearchCommand } from "@/components/layout/search-command"
import { UserMenu } from "@/components/layout/user-menu"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SessionProfile } from "@/types/domain"

/** Topbar (design.md §3): logo · search (⌘K) · upload · account. */
export function Topbar({ profile }: { profile: SessionProfile }) {
  return (
    <header className="sticky top-0 z-40 flex h-topbar items-center gap-2 border-b bg-surface px-3 sm:gap-4 sm:px-4 lg:pl-0">
      {/* Phones: icon only · sm–md: full logo · lg–xl: icon centred over the nav rail · 2xl: full logo over the wide sidebar */}
      <Brand
        className="shrink-0 lg:w-sidebar-rail lg:justify-center 2xl:w-sidebar-wide 2xl:justify-start 2xl:px-4"
        labelClassName="sr-only sm:not-sr-only lg:sr-only 2xl:not-sr-only"
      />
      <div className="flex flex-1 justify-end md:justify-center">
        <SearchCommand />
      </div>
      <Link
        href="/upload"
        className={cn(buttonVariants({ size: "lg" }), "hidden lg:inline-flex")}
      >
        <PlusIcon aria-hidden />
        Tải ảnh lên
      </Link>
      <UserMenu profile={profile} />
    </header>
  )
}
