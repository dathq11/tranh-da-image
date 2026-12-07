"use client"

import { useRouter } from "next/navigation"
import * as React from "react"

import { softDeleteImage, updateImage } from "@/app/(app)/images/[code]/actions"
import type { FieldErrorFromServer } from "@/components/image-detail/detail-edit-form"
import type { DetailFacts } from "@/components/image-detail/detail-info"
import { toast } from "@/components/ui/toast"
import { ClipboardUnsupportedError, copyImageToClipboard } from "@/lib/image/copy-image"
import {
  toEditInput,
  toFormFields,
  type EditableImage,
  type EditFormFields,
  type EditFormValues,
} from "@/lib/images/edit-schema"

const factsOf = (i: EditableImage): DetailFacts => ({
  colors: i.colors,
  sizeW: i.size_w_cm,
  sizeH: i.size_h_cm,
  stoneType: i.stone_type,
  tags: i.tags,
  postedAt: i.posted_at,
  note: i.note,
})

function formFieldsFrom(values: EditFormValues): EditFormFields {
  return {
    code: values.code,
    title: values.title,
    colors: values.colors,
    sizeW: values.sizeW?.toString() ?? "",
    sizeH: values.sizeH?.toString() ?? "",
    stoneType: values.stoneType,
    tags: values.tags.join(", "),
    note: values.note,
    postedAt: values.postedAt,
  }
}

/**
 * Displayed values, edit mode and the save/copy/delete actions of the detail page.
 * Edits are optimistic and rolled back when the server refuses (rule.md §10).
 */
export function useImageDetailState(image: EditableImage, query: string) {
  const router = useRouter()
  const [code, setCode] = React.useState(image.code)
  const [title, setTitle] = React.useState(image.title)
  const [facts, setFacts] = React.useState(() => factsOf(image))
  const [formFields, setFormFields] = React.useState(() => toFormFields(image))
  const [editing, setEditing] = React.useState(false)
  const [serverError, setServerError] = React.useState<FieldErrorFromServer>(null)
  const [, startTransition] = React.useTransition()

  const href = (c: string) => `/images/${encodeURIComponent(c)}${query}`
  const downloadUrl = `/api/download?code=${encodeURIComponent(image.code)}`

  function save(values: EditFormValues) {
    const before = { code, title, facts, formFields }
    // Optimistic: show the new values at once, roll back if the server refuses.
    setCode(values.code)
    setTitle(values.title || null)
    setFacts({
      colors: values.colors,
      sizeW: values.sizeW,
      sizeH: values.sizeH,
      stoneType: values.stoneType,
      tags: values.tags,
      postedAt: values.postedAt,
      note: values.note || null,
    })
    setFormFields(formFieldsFrom(values))
    setServerError(null)
    setEditing(false)
    startTransition(async () => {
      const result = await updateImage(toEditInput(image.id, values)).catch(() => null)
      if (result?.ok) {
        toast.add({ type: "success", title: "Đã lưu thay đổi" })
        if (result.code !== image.code) router.replace(href(result.code), { scroll: false })
        else router.refresh()
        return
      }
      setCode(before.code)
      setTitle(before.title)
      setFacts(before.facts)
      setFormFields(before.formFields)
      toast.add({ type: "error", title: "Chưa lưu được", description: result?.error ?? "Mất kết nối. Vui lòng thử lại." })
      if (result && !result.ok && result.field) {
        // Reopen the form with what the user typed, the faulty field marked.
        setFormFields(formFieldsFrom(values))
        setServerError({ field: result.field, message: result.error })
        setEditing(true)
      }
    })
  }

  async function copy() {
    try {
      await copyImageToClipboard(`${downloadUrl}&variant=medium`)
      toast.add({ type: "success", title: "Đã copy ảnh — dán vào Zalo để gửi khách" })
    } catch (error) {
      toast.add({
        type: "error",
        title: "Không copy được ảnh",
        description:
          error instanceof ClipboardUnsupportedError ? "Trình duyệt này chưa hỗ trợ. Hãy dùng “Tải ảnh gốc”." : "Vui lòng thử lại.",
      })
    }
  }

  function remove() {
    startTransition(async () => {
      const result = await softDeleteImage(image.id).catch(() => null)
      if (result?.ok) {
        toast.add({ type: "success", title: `Đã xoá ảnh ${code}` })
        router.replace(`/${query}`)
      } else {
        toast.add({ type: "error", title: "Không xoá được ảnh", description: result?.error ?? "Vui lòng thử lại." })
      }
    })
  }


  return { code, title, facts, formFields, editing, setEditing, serverError, setServerError, save, copy, remove, href, downloadUrl }
}
