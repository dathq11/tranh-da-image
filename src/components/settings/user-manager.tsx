"use client"

import { KeyRoundIcon, LockIcon, LockOpenIcon, PencilIcon, PlusIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"

import { createUser, resetPassword, setUserLocked, updateUser } from "@/app/(app)/settings/users/actions"
import { CreateUserDialog, EditUserDialog, PasswordDialog } from "@/components/settings/user-dialogs"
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
import { ROLE_LABELS, type ManagedUser } from "@/lib/settings/users"

const lastSeen = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" })

/** /settings "Người dùng" (admin only): add accounts, rename, change role, reset password, lock. */
export function UserManager({ users }: { users: ManagedUser[] }) {
  const router = useRouter()
  const [creating, setCreating] = React.useState(false)
  const [editing, setEditing] = React.useState<ManagedUser | null>(null)
  const [resetting, setResetting] = React.useState<ManagedUser | null>(null)
  const [locking, setLocking] = React.useState<ManagedUser | null>(null)
  const [pending, startTransition] = React.useTransition()

  function toggleLock(user: ManagedUser) {
    startTransition(async () => {
      const result = await setUserLocked({ id: user.id, locked: !user.locked }).catch(() => null)
      if (result?.ok) {
        toast.add({ type: "success", title: user.locked ? `Đã mở khoá ${user.fullName}` : `Đã khoá ${user.fullName}` })
        router.refresh()
      } else {
        toast.add({ type: "error", title: "Chưa thực hiện được", description: result?.error ?? "Mất kết nối. Vui lòng thử lại." })
      }
    })
  }

  const active = users.filter((user) => !user.locked).length

  return (
    <section aria-labelledby="users-heading" className="flex flex-col gap-3 rounded-lg border bg-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 id="users-heading" className="text-lg">Người dùng</h2>
          <Badge variant="secondary">{active} đang dùng</Badge>
        </div>
        <Button variant="outline" size="lg" onClick={() => setCreating(true)}>
          <PlusIcon aria-hidden />
          Thêm người dùng
        </Button>
      </div>

      <ul aria-busy={pending} className="flex flex-col divide-y rounded-md border">
        {users.map((user) => (
          <li key={user.id} className="flex items-center gap-3 px-3 py-2 data-[locked=true]:opacity-60" data-locked={user.locked}>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                <span className="truncate">{user.fullName}</span>
                {user.isSelf && <span className="text-xs font-normal text-muted-foreground">(bạn)</span>}
                <Badge variant={user.role === "admin" ? "default" : "outline"}>{ROLE_LABELS[user.role]}</Badge>
                {user.locked && <Badge variant="destructive">Đã khoá</Badge>}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
                {" · "}
                {user.lastSignInAt ? `Đăng nhập ${lastSeen.format(new Date(user.lastSignInAt))}` : "Chưa đăng nhập"}
              </p>
            </div>
            <div className="flex items-center">
              <Button variant="ghost" size="icon-lg" aria-label={`Sửa ${user.fullName}`} disabled={pending} onClick={() => setEditing(user)}>
                <PencilIcon aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon-lg"
                aria-label={`Đặt lại mật khẩu cho ${user.fullName}`}
                disabled={pending}
                onClick={() => setResetting(user)}
              >
                <KeyRoundIcon aria-hidden />
              </Button>
              {!user.isSelf && (
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={user.locked ? `Mở khoá ${user.fullName}` : `Khoá ${user.fullName}`}
                  disabled={pending}
                  onClick={() => (user.locked ? toggleLock(user) : setLocking(user))}
                  className={user.locked ? undefined : "text-muted-foreground hover:text-destructive"}
                >
                  {user.locked ? <LockOpenIcon aria-hidden /> : <LockIcon aria-hidden />}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <CreateUserDialog
        open={creating}
        onOpenChange={setCreating}
        submit={(values) => createUser(values)}
        onSaved={() => {
          setCreating(false)
          toast.add({ type: "success", title: "Đã thêm người dùng", description: "Nhớ gửi email và mật khẩu cho họ." })
          router.refresh()
        }}
      />
      <EditUserDialog
        user={editing}
        onOpenChange={(open) => !open && setEditing(null)}
        submit={(values) => updateUser({ id: editing?.id, ...values })}
        onSaved={() => {
          setEditing(null)
          toast.add({ type: "success", title: "Đã lưu người dùng" })
          router.refresh()
        }}
      />
      <PasswordDialog
        user={resetting}
        onOpenChange={(open) => !open && setResetting(null)}
        submit={(values) => resetPassword({ id: resetting?.id, ...values })}
        onSaved={() => {
          setResetting(null)
          toast.add({ type: "success", title: "Đã đặt mật khẩu mới" })
        }}
      />
      <AlertDialog open={locking !== null} onOpenChange={(open) => !open && setLocking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Khoá tài khoản “{locking?.fullName}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Người này không đăng nhập được nữa (phiên đang mở hết hạn trong tối đa 1 giờ). Ảnh họ đã đăng vẫn giữ nguyên.
              Bạn có thể mở khoá lại bất cứ lúc nào.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Giữ lại</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const target = locking
                setLocking(null)
                if (target) toggleLock(target)
              }}
            >
              Khoá
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
