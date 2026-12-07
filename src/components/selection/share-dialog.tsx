"use client"

import { CheckIcon, CopyIcon, ExternalLinkIcon } from "lucide-react"
import * as React from "react"

import { createShare } from "@/app/(app)/shares/actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatPostedAt } from "@/lib/gallery/format"
import { todayInVietnam } from "@/lib/date/vietnam"
import type { SelectedImage } from "@/lib/selection/selection"
import {
  DEFAULT_SHARE_EXPIRY,
  SHARE_EXPIRY_OPTIONS,
  SHARE_TITLE_MAX,
  sharePath,
  suggestShareTitle,
  type ShareExpiry,
} from "@/lib/shares/schema"

const EXPIRY_LABELS: Record<ShareExpiry, string> = { "7": "7 ngày", "30": "30 ngày", never: "Không hết hạn" }
const COPIED_MESSAGE = "Đã copy link — dán vào Zalo để gửi khách"

type ShareDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  images: readonly SelectedImage[]
}

type Created = { url: string; expiresAt: string | null }

/** design.md §8 "Dialog Tạo link": title, expiry, allow download → big link + Copy. */
export function ShareDialog({ open, onOpenChange, images }: ShareDialogProps) {
  const [created, setCreated] = React.useState<Created | null>(null)

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) setCreated(null)
      }}
    >
      <DialogContent>
        {created ? (
          <CreatedLink created={created} count={images.length} onDone={() => onOpenChange(false)} />
        ) : (
          // Keyed by open state so the form resets (fresh title suggestion) each time.
          <ShareForm key={String(open)} images={images} onCreated={setCreated} onCancel={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ShareForm({
  images,
  onCreated,
  onCancel,
}: {
  images: readonly SelectedImage[]
  onCreated: (created: Created) => void
  onCancel: () => void
}) {
  const [title, setTitle] = React.useState(() => suggestShareTitle(images.length))
  const [expiry, setExpiry] = React.useState<ShareExpiry>(DEFAULT_SHARE_EXPIRY)
  const [allowDownload, setAllowDownload] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [pending, startTransition] = React.useTransition()

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    startTransition(async () => {
      const result = await createShare({ imageIds: images.map((image) => image.id), title, expiry, allowDownload }).catch(
        () => null
      )
      if (!result?.ok) {
        setError(result?.error ?? "Mất kết nối. Vui lòng thử lại.")
        return
      }
      const url = new URL(sharePath(result.token), window.location.origin).toString()
      onCreated({ url, expiresAt: result.expiresAt })
      // Best effort: browsers that still honour the click gesture copy straight away.
      navigator.clipboard?.writeText(url).then(
        () => toast.add({ type: "success", title: COPIED_MESSAGE }),
        () => undefined
      )
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-6" noValidate>
      <DialogHeader>
        <DialogTitle>Tạo link chia sẻ</DialogTitle>
        <DialogDescription>
          {images.length} ảnh · khách mở link không cần đăng nhập, chỉ thấy mã và kích thước.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup className="gap-5">
        <Field>
          <FieldLabel htmlFor="share-title">Tiêu đề</FieldLabel>
          <Input
            id="share-title"
            value={title}
            maxLength={SHARE_TITLE_MAX}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Mẫu đá gửi anh/chị …"
          />
        </Field>
        <Field>
          <FieldLabel id="share-expiry-label">Hạn dùng</FieldLabel>
          <ToggleGroup
            aria-labelledby="share-expiry-label"
            variant="outline"
            spacing={0}
            value={[expiry]}
            onValueChange={(value) => {
              const next = SHARE_EXPIRY_OPTIONS.find((option) => option === value[0])
              if (next) setExpiry(next)
            }}
            className="w-full"
          >
            {SHARE_EXPIRY_OPTIONS.map((option) => (
              <ToggleGroupItem key={option} value={option} className="flex-1">
                {EXPIRY_LABELS[option]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor="share-download">Cho phép tải ảnh</FieldLabel>
            <FieldDescription>Khách tải được từng ảnh hoặc cả bộ (ZIP).</FieldDescription>
          </FieldContent>
          <Switch id="share-download" checked={allowDownload} onCheckedChange={setAllowDownload} />
        </Field>
        {error && <FieldError>{error}</FieldError>}
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Huỷ
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          Tạo link
        </Button>
      </DialogFooter>
    </form>
  )
}

function CreatedLink({ created, count, onDone }: { created: Created; count: number; onDone: () => void }) {
  const [copied, setCopied] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  async function copy() {
    try {
      await navigator.clipboard.writeText(created.url)
      setCopied(true)
      toast.add({ type: "success", title: COPIED_MESSAGE })
    } catch {
      inputRef.current?.select()
      toast.add({ type: "error", title: "Không copy được", description: "Link đã được bôi đen — bấm giữ để copy." })
    }
  }

  return (
    <div className="grid gap-6">
      <DialogHeader>
        <DialogTitle>Đã tạo link cho {count} ảnh</DialogTitle>
        <DialogDescription>
          {created.expiresAt ? `Link dùng được đến hết ${formatPostedAt(todayInVietnam(new Date(created.expiresAt)))}.` : "Link không hết hạn."}{" "}
          Quản lý, thu hồi ở mục Chia sẻ.
        </DialogDescription>
      </DialogHeader>
      <InputGroup>
        <InputGroupInput
          ref={inputRef}
          readOnly
          value={created.url}
          aria-label="Link chia sẻ"
          onFocus={(event) => event.currentTarget.select()}
          className="font-mono text-xs"
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            render={<a href={created.url} target="_blank" rel="noreferrer" />}
            nativeButton={false}
            aria-label="Mở link trong tab mới"
            size="icon-sm"
          >
            <ExternalLinkIcon aria-hidden />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Xong
        </Button>
        <Button size="lg" onClick={() => void copy()} autoFocus>
          {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
          {copied ? "Đã copy" : "Copy link"}
        </Button>
      </DialogFooter>
    </div>
  )
}
