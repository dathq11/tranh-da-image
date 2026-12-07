"use client"

import { toast } from "@/components/ui/toast"
import { ClipboardUnsupportedError, copyImageToClipboard } from "@/lib/image/copy-image"

/** Copies the 1600 px version of an image and reports the outcome (design.md §12 microcopy). */
export async function copyImageWithToast(code: string): Promise<void> {
  try {
    await copyImageToClipboard(`/api/download?code=${encodeURIComponent(code)}&variant=medium`)
    toast.add({ type: "success", title: "Đã copy ảnh — dán vào Zalo để gửi khách" })
  } catch (error) {
    toast.add({
      type: "error",
      title: "Không copy được ảnh",
      description:
        error instanceof ClipboardUnsupportedError ? "Trình duyệt này chưa hỗ trợ. Hãy dùng “Tải ZIP” hoặc “Tải ảnh gốc”." : "Vui lòng thử lại.",
    })
  }
}
