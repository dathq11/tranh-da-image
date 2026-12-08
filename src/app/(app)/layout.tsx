import { AppSidebar } from "@/components/layout/app-sidebar"
import { BottomNav } from "@/components/layout/bottom-nav"
import { Topbar } from "@/components/layout/topbar"
import { UploadSessionProvider } from "@/components/upload/upload-session"
import { requireUser } from "@/lib/auth/session"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireUser()

  return (
    // The upload batch lives here so it survives moving between pages.
    <UploadSessionProvider>
      <div className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Bỏ qua tới nội dung
        </a>
        <Topbar profile={profile} />
        <div className="flex flex-1">
          <AppSidebar />
          <main
            id="main"
            className="min-w-0 flex-1 pb-[calc(var(--spacing-bottom-nav)+env(safe-area-inset-bottom))] lg:pb-0"
          >
            {children}
          </main>
        </div>
        <BottomNav />
      </div>
    </UploadSessionProvider>
  )
}
