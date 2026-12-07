# Stone Gallery — Quản lý ảnh mẫu tranh đá

Web app nội bộ (desktop + mobile) để upload, tìm và gửi ảnh mẫu đá cho khách.
Đọc `CLAUDE.md` (bối cảnh, stack, dữ liệu), `design.md` (giao diện) và `rule.md` (quy tắc code) trước khi phát triển.

## Chạy local

```bash
pnpm install
cp .env.example .env.local   # điền NEXT_PUBLIC_SUPABASE_URL / ANON_KEY / SERVICE_ROLE_KEY
supabase start               # Supabase local (cần Docker)
supabase db reset            # chạy migrations + seed bảng màu, loại đá
pnpm db:types                # sinh lại src/types/database.ts từ DB
pnpm dev
```

Tạo user đầu tiên trong Supabase Studio (Authentication → Add user), rồi cấp quyền admin:

```sql
update public.profiles set role = 'admin' where id = '<user-id>';
```

## Kiểm tra trước khi commit

```bash
pnpm typecheck && pnpm lint && pnpm test
```

## Cấu trúc chính

- `src/app/(auth)/login` — đăng nhập (email/mật khẩu)
- `src/app/(app)` — khu vực nội bộ: Thư viện, Tải lên, Chia sẻ, Cài đặt
- `src/proxy.ts` — làm mới session Supabase và chặn route khi chưa đăng nhập (Next 16 `proxy`)
- `src/components/layout` — Topbar, sidebar (≥ lg), bottom nav (< lg)
- `src/lib/supabase` — client trình duyệt / server / service role (chỉ server)
- `supabase/migrations` — schema + RLS + bucket `stone-images` (private)
