import { z } from "zod"

/** The ZIP builder asks for a few files at a time so no URL is near expiry when it is fetched. */
export const SIGN_BATCH_MAX = 20

export const ZIP_VARIANTS = ["original", "medium"] as const
export type ZipVariant = (typeof ZIP_VARIANTS)[number]

export const signedFileSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string().regex(/^[A-Z0-9-]+\.[a-z0-9]+$/i),
  url: z.url(),
})
export type SignedFile = z.infer<typeof signedFileSchema>

export const signedFilesResponseSchema = z.object({ files: z.array(signedFileSchema) })
