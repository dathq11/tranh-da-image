"use client"

import { ChevronDownIcon, XIcon } from "lucide-react"
import * as React from "react"

import { ColorGrid } from "@/components/gallery/color-grid"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { type FieldPatch } from "@/lib/upload/review-state"
import type { ColorOption } from "@/types/gallery"

type BulkApplyBarProps = {
  count: number
  colors: ColorOption[]
  stoneTypes: { slug: string; name: string }[]
  today: string
  onApply: (patch: FieldPatch) => void
  onClear: () => void
  onRemove: () => void
}

/** design.md §6: "Áp dụng cho N dòng: Loại đá ▾ · Màu ▾ · Mô tả ▾ · Ngày đăng ▾". */
export function BulkApplyBar({ count, colors, stoneTypes, today, onApply, onClear, onRemove }: BulkApplyBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Áp dụng cho các dòng đã chọn"
      className="flex flex-wrap items-center gap-2 rounded-xl border bg-surface px-3 py-2 shadow-sm"
    >
      <span className="text-sm font-medium tabular">Áp dụng cho {count} dòng:</span>
      <BulkPopover label="Loại đá">
        {(close) => (
          <Select
            items={stoneTypes.map((t) => ({ value: t.slug, label: t.name }))}
            onValueChange={(value) => {
              if (value) {
                onApply({ stoneType: String(value) })
                close()
              }
            }}
          >
            <SelectTrigger aria-label="Loại đá cho các dòng đã chọn" className="w-full">
              <SelectValue placeholder="Chọn loại đá" />
            </SelectTrigger>
            <SelectContent>
              {stoneTypes.map((type) => (
                <SelectItem key={type.slug} value={type.slug}>
                  {type.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </BulkPopover>
      <BulkPopover label="Màu" wide>
        {(close) => <BulkColors colors={colors} onApply={(next) => (onApply({ colors: next }), close())} />}
      </BulkPopover>
      <BulkPopover label="Mô tả">
        {(close) => <BulkNote onApply={(note) => (onApply({ note }), close())} />}
      </BulkPopover>
      <BulkPopover label="Ngày đăng">
        {(close) => (
          <Input
            type="date"
            aria-label="Ngày đăng cho các dòng đã chọn"
            max={today}
            defaultValue={today}
            onChange={(event) => {
              if (event.target.value && event.target.value <= today) {
                onApply({ postedAt: event.target.value })
                close()
              }
            }}
            className="tabular"
          />
        )}
      </BulkPopover>
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={onRemove}>
          Bỏ khỏi danh sách
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Bỏ chọn" onClick={onClear}>
          <XIcon aria-hidden />
        </Button>
      </div>
    </div>
  )
}

function BulkPopover({
  label,
  wide = false,
  children,
}: {
  label: string
  wide?: boolean
  children: (close: () => void) => React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" size="sm" />}>
        {label}
        <ChevronDownIcon aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className={wide ? "w-72" : "w-64"}>
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  )
}

function BulkColors({ colors, onApply }: { colors: ColorOption[]; onApply: (colors: string[]) => void }) {
  const [value, setValue] = React.useState<string[]>([])
  return (
    <>
      <ColorGrid colors={colors} value={value} onChange={setValue} />
      <Button size="sm" disabled={value.length === 0} onClick={() => onApply(value)}>
        Áp dụng màu
      </Button>
    </>
  )
}

function BulkNote({ onApply }: { onApply: (note: string) => void }) {
  const [value, setValue] = React.useState("")
  const note = value.trim()
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (note) onApply(note)
      }}
    >
      <Input
        aria-label="Mô tả cho các dòng đã chọn"
        placeholder="vd Vân mây xám, mặt bóng"
        maxLength={2000}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <Button type="submit" size="sm" disabled={!note}>
        Áp dụng mô tả
      </Button>
    </form>
  )
}
