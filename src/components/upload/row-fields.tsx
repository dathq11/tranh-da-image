"use client"

import { CheckIcon, ChevronDownIcon, CircleAlertIcon, Loader2Icon, RotateCcwIcon, TriangleAlertIcon } from "lucide-react"
import * as React from "react"

import { ColorSwatches } from "@/components/gallery/color-swatch"
import { AutoBadge } from "@/components/upload/auto-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Toggle } from "@/components/ui/toggle"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { normalizeCode } from "@/lib/code/generate-code"
import { LOW_CONFIDENCE, parseTags, type FieldPatch, type ReviewRow } from "@/lib/upload/review-state"
import { cn } from "@/lib/utils"
import type { ColorOption } from "@/types/gallery"

/** Editors for one review row, shared by the desktop table and the mobile cards. */

export type FieldProps = {
  row: ReviewRow
  onEdit: (patch: FieldPatch) => void
  disabled: boolean
  error?: string
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
      <CircleAlertIcon aria-hidden className="size-3 shrink-0" />
      {message}
    </p>
  )
}

/** Keeps a text draft while typing; commits on blur/Enter and resyncs when the value changes elsewhere. */
function useDraft(value: string) {
  const [draft, setDraft] = React.useState(value)
  const [synced, setSynced] = React.useState(value)
  if (synced !== value) {
    setSynced(value)
    setDraft(value)
  }
  return [draft, setDraft] as const
}

const commitOnEnter = (event: React.KeyboardEvent<HTMLInputElement>) => {
  if (event.key === "Enter") event.currentTarget.blur()
}

export function CodeField({ row, onEdit, disabled, error }: FieldProps) {
  const [draft, setDraft] = useDraft(row.code)
  return (
    <div className="flex min-w-32 flex-col gap-1">
      <Input
        aria-label={`Mã ảnh ${row.fileName}`}
        aria-invalid={Boolean(error)}
        value={draft}
        disabled={disabled || !row.code}
        placeholder={row.code ? undefined : "Đang cấp mã…"}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          const next = normalizeCode(draft)
          setDraft(next)
          if (next !== row.code) onEdit({ code: next })
        }}
        onKeyDown={commitOnEnter}
        className="h-9 font-mono text-sm tabular uppercase"
      />
      <FieldError message={error} />
    </div>
  )
}

/** design.md §5.1 swatch grid (28px swatch + name), multi-select. */
export function ColorGrid({
  colors,
  value,
  onChange,
}: {
  colors: ColorOption[]
  value: string[]
  onChange: (next: string[]) => void
}) {
  const selected = new Set(value)
  return (
    <div className="grid grid-cols-4 gap-1">
      {colors.map((color) => {
        const pressed = selected.has(color.slug)
        return (
          <Toggle
            key={color.slug}
            pressed={pressed}
            onPressedChange={(next) =>
              onChange(colors.map((c) => c.slug).filter((slug) => (slug === color.slug ? next : selected.has(slug))))
            }
            className="group h-auto min-h-16 flex-col gap-1 px-0.5 py-1.5 text-xs font-normal whitespace-normal aria-pressed:bg-transparent"
          >
            <span
              aria-hidden
              className="grid size-7 place-items-center rounded-full border border-border ring-offset-2 ring-offset-background group-aria-pressed:ring-2 group-aria-pressed:ring-primary"
              style={{ background: color.hex }}
            >
              {pressed && (
                <span className="grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon className="size-3" strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="line-clamp-2 text-center leading-tight">{color.name_vi.replace("/", "/\u200b")}</span>
          </Toggle>
        )
      })}
    </div>
  )
}

export function ColorField({ row, onEdit, disabled, error, colors }: FieldProps & { colors: ColorOption[] }) {
  const lookup = React.useMemo(() => Object.fromEntries(colors.map((c) => [c.slug, c])), [colors])

  return (
    <div className="flex w-44 flex-col items-start gap-1">
      <Popover>
        <PopoverTrigger
          disabled={disabled}
          render={
            <Button
              variant="outline"
              size="sm"
              aria-label={`Màu của ${row.fileName}`}
              aria-invalid={Boolean(error)}
              className="h-9 w-full justify-between gap-2 font-normal"
            />
          }
        >
          {row.colors.length > 0 ? (
            <span className="flex min-w-0 items-center gap-2">
              <ColorSwatches slugs={row.colors} colors={lookup} max={3} />
              <span aria-hidden className="truncate">
                {row.colors.map((slug) => lookup[slug]?.name_vi.split("/")[0]).join(", ")}
              </span>
            </span>
          ) : (
            <span className="text-muted-foreground">{row.analyzed ? "Chọn màu" : "Đang phân tích…"}</span>
          )}
          <ChevronDownIcon aria-hidden className="size-4 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 gap-3">
          <ColorGrid colors={colors} value={row.colors} onChange={(next) => onEdit({ colors: next })} />
          {row.paletteHex.length > 0 && (
            <div className="flex items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
              Màu trích từ ảnh
              <span className="flex overflow-hidden rounded-sm border">
                {row.paletteHex.map((hex) => (
                  <span key={hex} aria-hidden className="h-4 w-5" style={{ background: hex }} />
                ))}
              </span>
            </div>
          )}
        </PopoverContent>
      </Popover>
      {/* Shares of a k-means palette are not a confidence: no percentage here. */}
      {row.auto.colors && <AutoBadge />}
      <FieldError message={error} />
    </div>
  )
}

function parseCm(value: string): number | null {
  const n = Number(value.replace(",", ".").trim())
  return value.trim() === "" || !Number.isFinite(n) ? null : Math.round(n * 10) / 10
}

export function SizeField({ row, onEdit, disabled, error }: FieldProps) {
  const [w, setW] = useDraft(row.sizeW?.toString() ?? "")
  const [h, setH] = useDraft(row.sizeH?.toString() ?? "")
  const lowConfidence = row.auto.size && (row.sizeConfidence ?? 0) < LOW_CONFIDENCE
  const readFailed = row.analyzed && row.decoded && row.ocrStatus !== "pending" && row.candidates.length === 0

  function commit() {
    const nextW = parseCm(w)
    const nextH = parseCm(h)
    if (nextW !== row.sizeW || nextH !== row.sizeH) onEdit({ size: { w: nextW, h: nextH } })
  }

  const inputs = (
    <div
      className={cn(
        "flex items-center gap-1 rounded-lg",
        lowConfidence && "ring-2 ring-warning ring-offset-1 ring-offset-background"
      )}
    >
      {[
        { label: "Rộng", value: w, set: setW },
        { label: "Cao", value: h, set: setH },
      ].map((side, i) => (
        <React.Fragment key={side.label}>
          {i === 1 && (
            <span aria-hidden className="text-muted-foreground">
              ×
            </span>
          )}
          <Input
            aria-label={`${side.label} (cm) – ${row.fileName}`}
            aria-invalid={Boolean(error)}
            inputMode="decimal"
            placeholder={side.label}
            value={side.value}
            disabled={disabled}
            onChange={(event) => side.set(event.target.value)}
            onBlur={commit}
            onKeyDown={commitOnEnter}
            className="h-9 w-16 px-2 text-center tabular"
          />
        </React.Fragment>
      ))}
      <span className="text-xs text-muted-foreground">cm</span>
    </div>
  )

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        {lowConfidence ? (
          <Tooltip>
            <TooltipTrigger render={<div />}>{inputs}</TooltipTrigger>
            <TooltipContent>OCR đọc được: “{row.sizeRaw}” — hãy kiểm tra</TooltipContent>
          </Tooltip>
        ) : (
          inputs
        )}
        {row.candidates.length > 1 && !disabled && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-sm" aria-label={`Kích thước khác đọc được – ${row.fileName}`} />}
            >
              <ChevronDownIcon aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Kích thước đọc được</DropdownMenuLabel>
                {row.candidates.map((candidate) => (
                  <DropdownMenuItem
                    key={`${candidate.w}x${candidate.h}`}
                    onClick={() => onEdit({ size: { w: candidate.w, h: candidate.h, raw: candidate.raw } })}
                    className="justify-between gap-4 tabular"
                  >
                    {candidate.w} × {candidate.h} cm
                    <span className="text-xs text-muted-foreground">{Math.round(candidate.confidence * 100)}%</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {row.auto.size && <AutoBadge confidence={row.sizeConfidence} />}
        {lowConfidence && (
          <span className="flex items-center gap-1 text-xs text-warning">
            <TriangleAlertIcon aria-hidden className="size-3" />
            Kiểm tra lại
          </span>
        )}
      </div>
      {readFailed && row.sizeW === null && !error && (
        <p className="max-w-56 text-xs text-muted-foreground">Không đọc được kích thước — nhập tay giúp mình nhé</p>
      )}
      <FieldError message={error} />
    </div>
  )
}

const NO_TYPE = "__none__"

export function StoneTypeField({
  row,
  onEdit,
  disabled,
  error,
  stoneTypes,
}: FieldProps & { stoneTypes: { slug: string; name: string }[] }) {
  const items = [{ value: NO_TYPE, label: "Chưa chọn" }, ...stoneTypes.map((t) => ({ value: t.slug, label: t.name }))]
  return (
    <div className="flex min-w-32 flex-col gap-1">
      <Select
        items={items}
        value={row.stoneType ?? NO_TYPE}
        disabled={disabled}
        onValueChange={(value) => onEdit({ stoneType: value === NO_TYPE || value == null ? null : String(value) })}
      >
        <SelectTrigger aria-label={`Loại đá – ${row.fileName}`} aria-invalid={Boolean(error)} className="h-9 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError message={error} />
    </div>
  )
}

export function TagsField({ row, onEdit, disabled, error }: FieldProps) {
  const [draft, setDraft] = useDraft(row.tags.join(", "))
  return (
    <div className="flex min-w-36 flex-col gap-1">
      <Input
        aria-label={`Tag – ${row.fileName}`}
        placeholder="vân mây, bóng…"
        value={draft}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          const tags = parseTags(draft)
          setDraft(tags.join(", "))
          if (tags.join("\n") !== row.tags.join("\n")) onEdit({ tags })
        }}
        onKeyDown={commitOnEnter}
        className="h-9"
      />
      <FieldError message={error} />
    </div>
  )
}

export function DateField({ row, onEdit, disabled, error, today }: FieldProps & { today: string }) {
  return (
    <div className="flex flex-col gap-1">
      <Input
        type="date"
        aria-label={`Ngày đăng – ${row.fileName}`}
        aria-invalid={Boolean(error)}
        value={row.postedAt}
        max={today}
        disabled={disabled}
        onChange={(event) => {
          if (event.target.value) onEdit({ postedAt: event.target.value })
        }}
        className="h-9 w-36 tabular"
      />
      <FieldError message={error} />
    </div>
  )
}

/** design.md §6: Đang đọc… → Sẵn sàng → Đang tải lên N% → Đã lưu ✓ / Lỗi — Thử lại. */
export function RowStatus({ row, onRetry }: { row: ReviewRow; onRetry: () => void }) {
  switch (row.phase) {
    case "uploading":
      return (
        <Progress value={row.progress} aria-label={`Đang tải lên ${row.progress}%`} className="w-28 flex-col gap-1">
          <span className="text-xs text-muted-foreground tabular">Đang tải lên {row.progress}%</span>
        </Progress>
      )
    case "saving":
      return (
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Loader2Icon aria-hidden className="size-4 animate-spin" />
          Đang lưu…
        </span>
      )
    case "saved":
      return (
        <span className="flex items-center gap-1.5 text-sm font-medium text-success">
          <CheckIcon aria-hidden className="size-4" />
          Đã lưu
        </span>
      )
    case "error":
      return (
        <div className="flex max-w-48 flex-col items-start gap-1">
          <span className="text-sm text-destructive">Lỗi</span>
          {row.error && !row.fieldError && <span className="text-xs text-muted-foreground">{row.error}</span>}
          {!row.fieldError && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RotateCcwIcon aria-hidden />
              Thử lại
            </Button>
          )}
        </div>
      )
    default:
      return !row.analyzed || !row.reservation ? (
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Loader2Icon aria-hidden className="size-4 animate-spin" />
          Đang đọc…
        </span>
      ) : (
        <span className="text-sm text-foreground">Sẵn sàng</span>
      )
  }
}
