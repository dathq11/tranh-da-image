"use client"

import { ArrowLeftIcon, CopyIcon, DownloadIcon, Link2Icon, PencilIcon, Trash2Icon } from "lucide-react"
import Link from "next/link"
import { preload } from "react-dom"
import { useRouter } from "next/navigation"
import * as React from "react"

import { DetailEditForm } from "@/components/image-detail/detail-edit-form"
import { DetailInfo } from "@/components/image-detail/detail-info"
import { ImageViewer } from "@/components/image-detail/image-viewer"
import { useDetailShortcuts } from "@/components/image-detail/use-detail-shortcuts"
import { useImageDetailState } from "@/components/image-detail/use-image-detail-state"
import { ShareDialog } from "@/components/selection/share-dialog"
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
import { Button, buttonVariants } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { LG_QUERY, useMediaQuery } from "@/hooks/use-media-query"
import { formatSize, imageAlt } from "@/lib/gallery/format"
import type { EditableImage } from "@/lib/images/edit-schema"
import type { ColorOption } from "@/types/gallery"

export type ImageDetailProps = {
  image: EditableImage & { palette_hex: string[]; px_width: number | null; px_height: number | null }
  mediumUrl: string | null
  colors: ColorOption[]
  stoneTypes: { slug: string; name: string }[]
  creatorName: string | null
  canDelete: boolean
  today: string
  /** Query string of the library view this page was opened from ("" or "?colors=…"). */
  query: string
  prevCode: string | null
  nextCode: string | null
  /** Neighbours' 1600 px photos, fetched at low priority so ←/→ shows them at once. */
  preloadUrls?: string[]
}

/** design.md §7: viewer + facts/edit panel + actions, with optimistic edits (rule.md §10). */
export function ImageDetail(props: ImageDetailProps) {
  const { image, colors, stoneTypes, query } = props
  const router = useRouter()
  const [confirmDelete, setConfirmDelete] = React.useState(false)
  const [shareOpen, setShareOpen] = React.useState(false)
  const state = useImageDetailState(image, query)
  const { code, title, facts, formFields, editing, setEditing, serverError, setServerError, save, copy, remove, href, downloadUrl } = state
  const colorLookup = React.useMemo(() => Object.fromEntries(colors.map((c) => [c.slug, c])), [colors])
  const typeLookup = React.useMemo(() => Object.fromEntries(stoneTypes.map((t) => [t.slug, t.name])), [stoneTypes])

  useDetailShortcuts(
    {
      onEdit: () => setEditing(true),
      onDownload: () => window.location.assign(downloadUrl),
      onCopy: () => void copy(),
      onPrev: props.prevCode ? () => router.push(href(props.prevCode!)) : undefined,
      onNext: props.nextCode ? () => router.push(href(props.nextCode!)) : undefined,
    },
    !editing && !confirmDelete && !shareOpen
  )

  for (const url of props.preloadUrls ?? []) preload(url, { as: "image", fetchPriority: "low" })

  const colorNames = facts.colors.flatMap((slug) => (colorLookup[slug] ? [colorLookup[slug].name_vi] : []))

  const isDesktop = useMediaQuery(LG_QUERY)
  // Focus the sheet body, not the first input: on phones that would pop the keyboard over the form.
  const sheetBodyRef = React.useRef<HTMLDivElement>(null)
  const prevHref = props.prevCode ? href(props.prevCode) : null
  const nextHref = props.nextCode ? href(props.nextCode) : null
  const cancelEdit = () => {
    setEditing(false)
    setServerError(null)
  }
  const editForm = (
    <DetailEditForm
      defaultValues={formFields}
      colors={colors}
      stoneTypes={stoneTypes}
      today={props.today}
      serverError={serverError}
      onSubmit={save}
      onCancel={cancelEdit}
      variant={isDesktop ? "panel" : "sheet"}
    />
  )

  return (
    <div className="flex flex-col gap-4">
      {/* Header: back on the left; share / delete on the right, away from the photo arrows. */}
      <div className="flex items-center justify-between gap-2">
        <Link href={`/${query}`} className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}>
          <ArrowLeftIcon aria-hidden />
          Thư viện ảnh
        </Link>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setShareOpen(true)}>
            <Link2Icon aria-hidden />
            Chia sẻ
          </Button>
          {props.canDelete && (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2Icon aria-hidden />
              Xoá
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-2">
          <ImageViewer
            mediumUrl={props.mediumUrl}
            originalUrl={`${downloadUrl}&inline=1`}
            alt={imageAlt(code, colorNames, formatSize(facts.sizeW, facts.sizeH))}
            width={image.px_width}
            height={image.px_height}
            prevHref={prevHref}
            nextHref={nextHref}
          />
          {image.palette_hex.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              Màu trích từ ảnh
              <span className="flex h-3 w-40 overflow-hidden rounded-sm border">
                {image.palette_hex.map((hex) => (
                  <span key={hex} aria-hidden className="flex-1" style={{ backgroundColor: hex }} />
                ))}
              </span>
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-4 rounded-xl border bg-surface p-4 lg:sticky lg:top-[calc(var(--spacing-topbar)+1rem)]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-mono text-xl font-semibold tabular">{code}</h1>
              {title && <p className="text-sm text-muted-foreground">{title}</p>}
            </div>
            {!(editing && isDesktop) && (
              <Button variant="outline" size="sm" className="shrink-0" onClick={() => setEditing(true)}>
                <PencilIcon aria-hidden />
                Sửa
              </Button>
            )}
          </div>

          {editing && isDesktop ? (
            editForm
          ) : (
            <>
              <DetailInfo facts={facts} colors={colorLookup} stoneTypes={typeLookup} creatorName={props.creatorName} />
              {/* Desktop actions; below lg they live in the fixed bar at the bottom. */}
              <div className="hidden flex-col gap-2 border-t pt-4 lg:flex">
                <a href={downloadUrl} className={buttonVariants({ size: "lg", className: "w-full" })}>
                  <DownloadIcon aria-hidden />
                  Tải ảnh gốc
                </a>
                <Button variant="outline" size="lg" className="w-full" onClick={() => void copy()}>
                  <CopyIcon aria-hidden />
                  Copy ảnh
                </Button>
                <p className="text-xs text-muted-foreground">
                  Phím tắt: <Kbd>E</Kbd> sửa · <Kbd>D</Kbd> tải · <Kbd>C</Kbd> copy · <Kbd>←</Kbd> <Kbd>→</Kbd> ảnh trước/sau
                </p>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* < lg: replaces the bottom nav on this page (BottomNav hides itself on /images/…). */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface pb-safe lg:hidden">
        <div className="mx-auto grid h-bottom-nav max-w-lg grid-cols-2 items-center gap-2 px-4">
          <a href={downloadUrl} className={buttonVariants({ size: "lg", className: "w-full" })}>
            <DownloadIcon aria-hidden />
            Tải ảnh gốc
          </a>
          <Button variant="outline" size="lg" className="w-full" onClick={() => void copy()}>
            <CopyIcon aria-hidden />
            Copy ảnh
          </Button>
        </div>
      </div>

      {/* < lg: edit in a bottom sheet; saving closes it and stays on this image. */}
      <Sheet open={editing && !isDesktop} onOpenChange={(open) => !open && cancelEdit()}>
        <SheetContent side="bottom" initialFocus={sheetBodyRef} className="max-h-[90dvh] gap-0 overflow-y-auto rounded-t-2xl">
          <SheetHeader className="border-b">
            <SheetTitle>Sửa ảnh {code}</SheetTitle>
          </SheetHeader>
          <div ref={sheetBodyRef} tabIndex={-1} className="px-4 pt-4 outline-none">
            {!isDesktop && editForm}
          </div>
        </SheetContent>
      </Sheet>

      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} images={[{ id: image.id, code }]} />

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá ảnh {code}?</AlertDialogTitle>
            <AlertDialogDescription>Bạn có thể khôi phục trong 30 ngày.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Giữ lại</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              Xoá ảnh
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
