"use client"

import { SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"

import { searchHref } from "@/components/layout/helpers"
import { NAV_ITEMS } from "@/components/layout/nav-items"
import { Button } from "@/components/ui/button"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"

const PLACEHOLDER = "Tìm theo mã, tên hoặc ghi chú…"

/**
 * ⌘K / Ctrl+K command palette. Wide fake input on ≥ md, icon button on phones.
 */
export function SearchCommand() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  function go(href: string) {
    setOpen(false)
    setQuery("")
    router.push(href)
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="hidden h-10 w-full max-w-md justify-start gap-2 bg-surface px-3 font-normal text-muted-foreground md:flex"
      >
        <SearchIcon aria-hidden />
        <span className="flex-1 truncate text-left">{PLACEHOLDER}</span>
        <Kbd>⌘K</Kbd>
      </Button>
      <Button
        variant="ghost"
        size="icon-lg"
        onClick={() => setOpen(true)}
        className="md:hidden"
        aria-label="Tìm kiếm"
      >
        <SearchIcon aria-hidden />
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Tìm kiếm"
        description="Tìm ảnh theo mã, tên hoặc ghi chú, hoặc chuyển nhanh tới một trang"
      >
        <CommandInput
          placeholder={PLACEHOLDER}
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>Không có gợi ý phù hợp</CommandEmpty>
          {query.trim() && (
            <CommandGroup heading="Tìm ảnh">
              <CommandItem value={`search ${query}`} onSelect={() => go(searchHref(query))}>
                <SearchIcon aria-hidden />
                Tìm “{query.trim()}” trong thư viện
              </CommandItem>
            </CommandGroup>
          )}
          <CommandGroup heading="Đi tới">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <CommandItem key={item.href} value={item.label} onSelect={() => go(item.href)}>
                  <Icon aria-hidden />
                  {item.label}
                </CommandItem>
              )
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  )
}
