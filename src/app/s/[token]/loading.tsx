import { PageLoadingOverlay } from "@/components/layout/page-loading"

/** Customer share page: the server signs every photo URL first, so show a spinner meanwhile. */
export default function ShareLoading() {
  return <PageLoadingOverlay label="Đang tải bộ sưu tập…" />
}
