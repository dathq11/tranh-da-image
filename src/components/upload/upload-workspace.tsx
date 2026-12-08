"use client"

import { ImageOffIcon, Trash2Icon } from "lucide-react"
import * as React from "react"

import { BulkApplyBar } from "@/components/upload/bulk-apply-bar"
import { Dropzone } from "@/components/upload/dropzone"
import { PreviewSheet } from "@/components/upload/preview-sheet"
import {
  CodeField,
  ColorField,
  DateField,
  RowStatus,
  SizeField,
  StoneTypeField,
  TagsField,
} from "@/components/upload/row-fields"
import { useUploadBatch } from "@/components/upload/use-upload-batch"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { todayInVietnam } from "@/lib/date/vietnam"
import {
  duplicateCodesOf,
  isEditable,
  rowProblems,
  savableRows,
  type FieldPatch,
  type ReviewRow,
} from "@/lib/upload/review-state"
import { cn } from "@/lib/utils"
import type { ColorOption } from "@/types/gallery"

type UploadWorkspaceProps = {
  colors: ColorOption[]
  stoneTypes: { slug: string; name: string }[]
}

/** design.md §6: dropzone → review table (analysis runs in the background) → "Lưu tất cả". */
export function UploadWorkspace({ colors, stoneTypes }: UploadWorkspaceProps) {
  const standardColors = React.useMemo(() => colors.map(({ slug, hex }) => ({ slug, hex })), [colors])
  const batch = useUploadBatch(standardColors)
  const { rows } = batch
  const [previewKey, setPreviewKey] = React.useState<string | null>(null)
  const [confirmCancel, setConfirmCancel] = React.useState(false)
  const today = todayInVietnam(new Date())

  const duplicates = React.useMemo(() => duplicateCodesOf(rows), [rows])
  const savable = React.useMemo(() => savableRows(rows), [rows])
  const unsaved = rows.filter((r) => r.phase !== "saved")
  const busy = rows.some((r) => r.phase === "uploading" || r.phase === "saving")
  const reading = unsaved.filter((r) => !r.analyzed || (!r.reservation && r.phase !== "error")).length
  const selected = rows.filter((r) => r.selected)
  const selectable = rows.filter((r) => r.phase !== "saved")

  // design.md §6: warn before leaving with unsaved photos.
  React.useEffect(() => {
    if (unsaved.length === 0) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [unsaved.length])

  const previewRow = rows.find((r) => r.key === previewKey) ?? null

  if (rows.length === 0) return <Dropzone onFiles={batch.addFiles} />

  const fieldsFor = (row: ReviewRow) => {
    const problems = rowProblems(row, duplicates)
    const common = {
      row,
      disabled: !isEditable(row),
      onEdit: (patch: FieldPatch) => batch.edit(row.key, patch),
    }
    return {
      code: <CodeField {...common} error={problems.code} />,
      colors: <ColorField {...common} error={problems.colors} colors={colors} />,
      size: <SizeField {...common} error={problems.size} />,
      stoneType: <StoneTypeField {...common} error={problems.stoneType} stoneTypes={stoneTypes} />,
      tags: <TagsField {...common} error={problems.tags} />,
      postedAt: <DateField {...common} error={problems.postedAt} today={today} />,
      status: <RowStatus row={row} onRetry={() => batch.retry(row.key)} />,
    }
  }

  const thumb = (row: ReviewRow, className: string) => (
    <button
      type="button"
      onClick={() => setPreviewKey(row.key)}
      aria-label={`Xem lớn ${row.fileName}`}
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-md bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      {batch.previewUrl(row.key) ? (
        // eslint-disable-next-line @next/next/no-img-element -- local object URL
        <img src={batch.previewUrl(row.key)!} alt="" className="size-full object-cover" />
      ) : (
        <ImageOffIcon aria-hidden className="size-5 text-muted-foreground" />
      )}
    </button>
  )

  const selectBox = (row: ReviewRow) => (
    <Checkbox
      aria-label={`Chọn ${row.code || row.fileName}`}
      checked={row.selected}
      disabled={row.phase === "saved"}
      onCheckedChange={(checked) => batch.select(row.key, checked)}
    />
  )

  const allSelected = selectable.length > 0 && selectable.every((r) => r.selected)

  return (
    <div className="flex flex-col gap-4">
      <Dropzone onFiles={batch.addFiles} compact />

      {selected.length > 0 && (
        <BulkApplyBar
          count={selected.length}
          colors={colors}
          stoneTypes={stoneTypes}
          today={today}
          onApply={batch.applySelected}
          onClear={() => batch.selectAll(false)}
          onRemove={() => batch.remove(selected.filter(isEditable).map((r) => r.key))}
        />
      )}

      {/* Desktop: one row per photo (design.md §6). */}
      <div className="hidden overflow-hidden rounded-xl border bg-surface lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Chọn tất cả"
                  checked={allSelected}
                  indeterminate={!allSelected && selected.length > 0}
                  onCheckedChange={(checked) => batch.selectAll(checked)}
                />
              </TableHead>
              <TableHead>Ảnh</TableHead>
              <TableHead>Mã</TableHead>
              <TableHead>Màu</TableHead>
              <TableHead>Kích thước (R × C)</TableHead>
              <TableHead>Loại đá</TableHead>
              <TableHead>Tag</TableHead>
              <TableHead>Ngày đăng</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="w-10">
                <span className="sr-only">Xoá</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const f = fieldsFor(row)
              return (
                <TableRow key={row.key} data-state={row.selected ? "selected" : undefined} className="align-top">
                  <TableCell className="pt-4">{selectBox(row)}</TableCell>
                  <TableCell>{thumb(row, "size-14")}</TableCell>
                  <TableCell>{f.code}</TableCell>
                  <TableCell>{f.colors}</TableCell>
                  <TableCell>{f.size}</TableCell>
                  <TableCell>{f.stoneType}</TableCell>
                  <TableCell>{f.tags}</TableCell>
                  <TableCell>{f.postedAt}</TableCell>
                  <TableCell className="pt-3.5">{f.status}</TableCell>
                  <TableCell>
                    {isEditable(row) && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Bỏ ${row.fileName} khỏi danh sách`}
                        onClick={() => batch.remove([row.key])}
                      >
                        <Trash2Icon aria-hidden />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mobile/tablet: one card per photo. */}
      <ul className="flex flex-col gap-3 lg:hidden">
        {rows.map((row) => {
          const f = fieldsFor(row)
          return (
            <li
              key={row.key}
              className={cn("flex flex-col gap-3 rounded-xl border bg-surface p-3", row.selected && "border-primary")}
            >
              <div className="flex items-start gap-3">
                {thumb(row, "size-20")}
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-center gap-2">
                    {selectBox(row)}
                    <span className="truncate text-xs text-muted-foreground">{row.fileName}</span>
                    {isEditable(row) && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="ml-auto"
                        aria-label={`Bỏ ${row.fileName} khỏi danh sách`}
                        onClick={() => batch.remove([row.key])}
                      >
                        <Trash2Icon aria-hidden />
                      </Button>
                    )}
                  </div>
                  {f.status}
                </div>
              </div>
              <dl className="grid grid-cols-[5.5rem_1fr] items-start gap-x-3 gap-y-2 text-sm">
                <dt className="pt-2 text-muted-foreground">Mã</dt>
                <dd>{f.code}</dd>
                <dt className="pt-2 text-muted-foreground">Màu</dt>
                <dd>{f.colors}</dd>
                <dt className="pt-2 text-muted-foreground">Kích thước</dt>
                <dd>{f.size}</dd>
                <dt className="pt-2 text-muted-foreground">Loại đá</dt>
                <dd>{f.stoneType}</dd>
                <dt className="pt-2 text-muted-foreground">Tag</dt>
                <dd>{f.tags}</dd>
                <dt className="pt-2 text-muted-foreground">Ngày đăng</dt>
                <dd>{f.postedAt}</dd>
              </dl>
            </li>
          )
        })}
      </ul>

      {/* Keeps the last row clear of the fixed action bar below. */}
      <div aria-hidden className="h-20" />

      {/* Primary action bottom-right (design.md §6): always pinned to the bottom of the screen,
          beside the sidebar on desktop and above the bottom nav on mobile. */}
      <div className="fixed inset-x-0 bottom-[calc(var(--spacing-bottom-nav)+env(safe-area-inset-bottom))] z-30 border-t bg-surface/95 backdrop-blur lg:bottom-0 lg:left-sidebar-rail 2xl:left-sidebar-wide">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-wrap items-center justify-end gap-3 px-4 py-3 sm:px-6">
          <p className="mr-auto text-sm text-muted-foreground tabular" aria-live="polite">
            {rows.length - unsaved.length > 0 && `Đã lưu ${rows.length - unsaved.length}/${rows.length}`}
            {reading > 0 && `${rows.length - unsaved.length > 0 ? " · " : ""}Đang đọc ${reading} ảnh…`}
          </p>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => (unsaved.length > 0 ? setConfirmCancel(true) : batch.remove(rows.map((r) => r.key)))}
          >
            {unsaved.length > 0 ? "Huỷ" : "Xong"}
          </Button>
          <Button disabled={busy || savable.length === 0} onClick={() => void batch.saveAll()}>
            Lưu tất cả ({savable.length})
          </Button>
        </div>
      </div>

      <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Bỏ {unsaved.length} ảnh chưa lưu?</AlertDialogTitle>
            <AlertDialogDescription>Thông tin đã nhập cho các ảnh này sẽ mất. Ảnh đã lưu không bị ảnh hưởng.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Tiếp tục sửa</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => batch.remove(rows.map((r) => r.key))}>
              Bỏ ảnh
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PreviewSheet
        row={previewRow}
        previewUrl={previewRow ? batch.previewUrl(previewRow.key) : null}
        onOpenChange={(open) => !open && setPreviewKey(null)}
      />
    </div>
  )
}
