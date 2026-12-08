"use client"

import { ChevronLeftIcon, ChevronRightIcon, CopyIcon, DownloadIcon, Link2Icon, PencilIcon, Trash2Icon } from "lucide-react"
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

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-2">
        <ImageViewer
          mediumUrl={props.mediumUrl}
          originalUrl={`${downloadUrl}&inline=1`}
          alt={imageAlt(code, colorNames, formatSize(facts.sizeW, facts.sizeH))}
          width={image.px_width}
          height={image.px_height}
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
          <div className="flex shrink-0 items-center gap-1">
            <NavButton href={props.prevCode ? href(props.prevCode) : null} label="Ảnh trước" icon={<ChevronLeftIcon aria-hidden />} />
            <NavButton href={props.nextCode ? href(props.nextCode) : null} label="Ảnh sau" icon={<ChevronRightIcon aria-hidden />} />
            {!editing && (
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <PencilIcon aria-hidden />
                Sửa
              </Button>
            )}
          </div>
        </div>

        {editing ? (
          <DetailEditForm
            defaultValues={formFields}
            colors={colors}
            stoneTypes={stoneTypes}
            today={props.today}
            serverError={serverError}
            onSubmit={save}
            onCancel={() => {
              setEditing(false)
              setServerError(null)
            }}
          />
        ) : (
          <>
            <DetailInfo facts={facts} colors={colorLookup} stoneTypes={typeLookup} creatorName={props.creatorName} />
            <div className="flex flex-col gap-2 border-t pt-4">
              <a href={downloadUrl} className={buttonVariants({ size: "lg", className: "w-full" })}>
                <DownloadIcon aria-hidden />
                Tải ảnh gốc
              </a>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => void copy()}>
                  <CopyIcon aria-hidden />
                  Copy ảnh
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => setShareOpen(true)}>
                  <Link2Icon aria-hidden />
                  Chia sẻ
                </Button>
                {props.canDelete && (
                  <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                    <Trash2Icon aria-hidden />
                    Xoá
                  </Button>
                )}
              </div>
              <p className="hidden text-xs text-muted-foreground lg:block">
                Phím tắt: <Kbd>E</Kbd> sửa · <Kbd>D</Kbd> tải · <Kbd>C</Kbd> copy · <Kbd>←</Kbd> <Kbd>→</Kbd> ảnh trước/sau
              </p>
            </div>
          </>
        )}
      </aside>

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

function NavButton({ href, label, icon }: { href: string | null; label: string; icon: React.ReactNode }) {
  if (!href) {
    return (
      <Button variant="ghost" size="icon-sm" aria-label={label} disabled>
        {icon}
      </Button>
    )
  }
  return (
    // Prefetch the whole neighbour page so ←/→ switch without waiting on the server.
    <Link href={href} prefetch aria-label={label} className={buttonVariants({ variant: "ghost", size: "icon-sm" })}>
      {icon}
    </Link>
  )
}
