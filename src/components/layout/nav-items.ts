import {
  ImagesIcon,
  type LucideIcon,
  SettingsIcon,
  Share2Icon,
  UploadIcon,
} from "lucide-react"

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Thư viện", icon: ImagesIcon },
  { href: "/upload", label: "Tải lên", icon: UploadIcon },
  { href: "/shares", label: "Chia sẻ", icon: Share2Icon },
  { href: "/settings", label: "Cài đặt", icon: SettingsIcon },
]

/** "/" also owns image detail pages, since they are reached from the library. */
export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname.startsWith("/images/")
  return pathname === href || pathname.startsWith(`${href}/`)
}
