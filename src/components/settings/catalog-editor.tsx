"use client"

import { ArrowDownIcon, ArrowUpIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"

import {
  createColor,
  createStoneType,
  deleteColor,
  deleteStoneType,
  moveColor,
  updateColor,
  updateStoneType,
} from "@/app/(app)/settings/actions"
import { ColorDialog, StoneTypeDialog } from "@/components/settings/catalog-dialogs"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import type { CatalogResult } from "@/lib/settings/schema"

export type CatalogColor = { slug: string; name: string; hex: string }
export type CatalogStoneType = { slug: string; name: string }

type Editing =
  | { kind: "stone-type"; item: CatalogStoneType | null }
  | { kind: "color"; item: CatalogColor | null }
  | null

type Deleting = { kind: "stone-type" | "color"; slug: string; name: string } | null

type CatalogEditorProps = { colors: CatalogColor[]; stoneTypes: CatalogStoneType[]; canEdit: boolean }

/** /settings: colors and stone types; admins add, rename, recolor, reorder and delete (CLAUDE.md §2). */
export function CatalogEditor({ colors, stoneTypes, canEdit }: CatalogEditorProps) {
  const router = useRouter()
  const [editing, setEditing] = React.useState<Editing>(null)
  const [deleting, setDeleting] = React.useState<Deleting>(null)
  const [pending, startTransition] = React.useTransition()

  function saved(message: string) {
    setEditing(null)
    toast.add({ type: "success", title: message })
    router.refresh()
  }

  function run(action: () => Promise<CatalogResult>, success: string | null) {
    startTransition(async () => {
      const result = await action().catch(() => null)
      if (result?.ok) {
        if (success) toast.add({ type: "success", title: success })
        router.refresh()
      } else {
        toast.add({ type: "error", title: "Chưa thực hiện được", description: result?.error ?? "Mất kết nối. Vui lòng thử lại." })
      }
    })
  }

  const editingStoneType = editing?.kind === "stone-type" ? editing.item : null
  const editingColor = editing?.kind === "color" ? editing.item : null

  return (
    <>
      <section aria-labelledby="colors-heading" className="flex flex-col gap-3 rounded-lg border bg-surface p-4 sm:p-6">
        <SectionHeader id="colors-heading" title="Bảng màu chuẩn" count={`${colors.length} màu`}>
          {canEdit && (
            <Button variant="outline" size="lg" onClick={() => setEditing({ kind: "color", item: null })}>
              <PlusIcon aria-hidden />
              Thêm màu
            </Button>
          )}
        </SectionHeader>
        {canEdit ? (
          <ul aria-busy={pending} className="flex flex-col divide-y rounded-md border">
            {colors.map((color, index) => (
              <li key={color.slug} className="flex items-center gap-3 px-3 py-2">
                <Swatch hex={color.hex} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{color.name}</p>
                  <p className="font-mono text-xs text-muted-foreground uppercase tabular">{color.hex}</p>
                </div>
                <div className="flex items-center">
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Đưa ${color.name} lên trên`}
                    disabled={pending || index === 0}
                    onClick={() => run(() => moveColor({ slug: color.slug, direction: "up" }), null)}
                  >
                    <ArrowUpIcon aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Đưa ${color.name} xuống dưới`}
                    disabled={pending || index === colors.length - 1}
                    onClick={() => run(() => moveColor({ slug: color.slug, direction: "down" }), null)}
                  >
                    <ArrowDownIcon aria-hidden />
                  </Button>
                  <RowActions
                    name={color.name}
                    disabled={pending}
                    onEdit={() => setEditing({ kind: "color", item: color })}
                    onDelete={() => setDeleting({ kind: "color", slug: color.slug, name: color.name })}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {colors.map((color) => (
              <li key={color.slug} className="flex items-center gap-2 text-sm">
                <Swatch hex={color.hex} />
                <span className="truncate">{color.name}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="stone-types-heading" className="flex flex-col gap-3 rounded-lg border bg-surface p-4 sm:p-6">
        <SectionHeader id="stone-types-heading" title="Loại đá" count={`${stoneTypes.length} loại`}>
          {canEdit && (
            <Button variant="outline" size="lg" onClick={() => setEditing({ kind: "stone-type", item: null })}>
              <PlusIcon aria-hidden />
              Thêm loại đá
            </Button>
          )}
        </SectionHeader>
        {stoneTypes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có loại đá nào.</p>
        ) : canEdit ? (
          <ul aria-busy={pending} className="flex flex-col divide-y rounded-md border">
            {stoneTypes.map((type) => (
              <li key={type.slug} className="flex items-center gap-3 px-3 py-2">
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{type.name}</p>
                <RowActions
                  name={type.name}
                  disabled={pending}
                  onEdit={() => setEditing({ kind: "stone-type", item: type })}
                  onDelete={() => setDeleting({ kind: "stone-type", slug: type.slug, name: type.name })}
                />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {stoneTypes.map((type) => (
              <li key={type.slug}>
                <Badge variant="outline" className="h-8 px-3 text-sm">{type.name}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canEdit && (
        <>
          <StoneTypeDialog
            open={editing?.kind === "stone-type"}
            onOpenChange={(open) => !open && setEditing(null)}
            initialName={editingStoneType?.name ?? null}
            submit={(values) =>
              editingStoneType ? updateStoneType({ slug: editingStoneType.slug, ...values }) : createStoneType(values)
            }
            onSaved={() => saved(editingStoneType ? "Đã lưu loại đá" : "Đã thêm loại đá")}
          />
          <ColorDialog
            open={editing?.kind === "color"}
            onOpenChange={(open) => !open && setEditing(null)}
            initial={editingColor ? { name: editingColor.name, hex: editingColor.hex } : null}
            submit={(values) => (editingColor ? updateColor({ slug: editingColor.slug, ...values }) : createColor(values))}
            onSaved={() => saved(editingColor ? "Đã lưu màu" : "Đã thêm màu")}
          />
          <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Xoá {deleting?.kind === "color" ? "màu" : "loại đá"} “{deleting?.name}”?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Chỉ xoá được khi chưa có ảnh nào dùng. Nếu đang có ảnh dùng, hệ thống sẽ báo số ảnh và không xoá.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Giữ lại</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    const target = deleting
                    setDeleting(null)
                    if (!target) return
                    run(
                      () => (target.kind === "color" ? deleteColor(target.slug) : deleteStoneType(target.slug)),
                      `Đã xoá ${target.kind === "color" ? "màu" : "loại đá"} “${target.name}”`
                    )
                  }}
                >
                  Xoá
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </>
  )
}

function SectionHeader({ id, title, count, children }: { id: string; title: string; count: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <h2 id={id} className="text-lg">{title}</h2>
        <Badge variant="secondary">{count}</Badge>
      </div>
      {children}
    </div>
  )
}

function Swatch({ hex }: { hex: string }) {
  return (
    <span
      aria-hidden
      className="size-7 shrink-0 rounded-full border"
      // Swatch color comes from data — the one allowed inline color (rule.md §4).
      style={{ backgroundColor: hex }}
    />
  )
}

function RowActions({ name, disabled, onEdit, onDelete }: { name: string; disabled: boolean; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex items-center">
      <Button variant="ghost" size="icon-lg" aria-label={`Sửa ${name}`} disabled={disabled} onClick={onEdit}>
        <PencilIcon aria-hidden />
      </Button>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label={`Xoá ${name}`}
        disabled={disabled}
        onClick={onDelete}
        className="text-muted-foreground hover:text-destructive"
      >
        <Trash2Icon aria-hidden />
      </Button>
    </div>
  )
}
