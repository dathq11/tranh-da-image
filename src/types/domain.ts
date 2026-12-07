import { z } from "zod"

export const roleSchema = z.enum(["admin", "staff"])
export type Role = z.infer<typeof roleSchema>

export type SessionProfile = {
  id: string
  email: string | null
  fullName: string
  role: Role
}
