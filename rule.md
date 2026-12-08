# rule.md — Quy tắc code cho Stone Gallery

> Claude Code phải tuân thủ toàn bộ file này. Nếu một quy tắc cản trở yêu cầu, **dừng lại và hỏi** thay vì tự ý bỏ qua.

## 1. Quy tắc chung

- Không tự đổi tech stack đã chốt trong `CLAUDE.md`. Không thêm dependency mới khi chưa nêu lý do và được đồng ý (trừ devDependency cho test/lint).
- Làm từng bước nhỏ, mỗi bước build được. Không để code dở dang, không để `TODO` không có người xử lý.
- Trước khi báo "xong": `pnpm typecheck`, `pnpm lint`, `pnpm test` đều phải pass.
- Không xoá hay viết lại file lớn khi chỉ cần sửa một phần.
- Giao diện: **tiếng Việt có dấu**. Code, tên biến, commit, comment kỹ thuật: **tiếng Anh**.

## 2. TypeScript

- `strict: true`, `noUncheckedIndexedAccess: true`. Không dùng `any`; dùng `unknown` rồi thu hẹp kiểu.
- Không dùng `as` để ép kiểu dữ liệu từ bên ngoài (API, form, URL, DB) — luôn validate bằng **zod**.
- Kiểu DB lấy từ `src/types/database.ts` (sinh bằng `supabase gen types`), không tự viết tay.
- Ưu tiên `type` hơn `interface` trừ khi cần mở rộng. Export kiểu domain từ `src/types/`.

## 3. Next.js & React

- Mặc định là **Server Component**. Chỉ thêm `"use client"` khi cần state, effect, event handler hoặc API trình duyệt (OCR, canvas, clipboard).
- Mutation dùng **Server Actions** (validate zod ở đầu action, kiểm tra quyền). Route Handler chỉ cho: OCR AI, download ký URL, webhook.
- Không fetch dữ liệu trong `useEffect`; dùng RSC hoặc TanStack Query.
- Filter state **phải** nằm trên URL qua `nuqs` (single source of truth). Không nhân bản filter vào useState.
- Component ≤ ~200 dòng; tách hook (`useXxx`) khi logic > 30 dòng.
- Tên file: `kebab-case.tsx`; tên component: `PascalCase`; hook: `useCamelCase`.
- Không dùng `index` làm `key` cho danh sách ảnh — dùng `id`.
- Dùng `next/image` cho thumbnail với `sizes` chính xác; ảnh gốc chỉ tải khi user bấm tải/zoom.

## 4. Styling & responsive

- Mobile-first: viết class cho mobile trước, mở rộng bằng `sm:`/`md:`/`lg:`. Mọi màn phải dùng được ở 360px.
- Touch target ≥ 40px trên mobile (`size-10`); trên desktop được phép nhỏ hơn.
- Tôn trọng safe-area iOS (`pb-safe`) cho bottom nav / SelectionBar.

- Chỉ dùng Tailwind + design tokens trong `globals.css`. **Không hardcode hex, px tuỳ ý** trong className (vd `text-[#333]`, `mt-[13px]`).
  - Ngoại lệ duy nhất: màu swatch lấy từ dữ liệu (`colors.hex`, `palette_hex`) → truyền qua `style={{ backgroundColor }}`.
- Không dùng `transition-all`; chỉ transition `opacity`, `transform`, `colors`.
- Không gradient, glow, shadow trang trí trên card. Shadow chỉ cho popover/dialog/SelectionBar.
- **Luôn dùng component shadcn** trong `src/components/ui` (Button, Table, Alert, Select, …) thay vì thẻ HTML tự style (`<button>`, `<table>`, `<input>`…). Chỉ tự viết khi shadcn không có (vd swatch màu, thumbnail); thiếu thì `pnpm dlx shadcn add <tên>` trước.
- Dùng `cn()` để gộp class. Biến thể component dùng `cva`.
- Mọi phần tử tương tác có trạng thái `hover`, `focus-visible`, `disabled`, và `aria-*` phù hợp.
- Hỗ trợ dark mode bằng token; không viết màu riêng cho dark trong component.

## 5. Supabase & dữ liệu

- **Bật RLS cho mọi bảng.** Không bao giờ dùng `SUPABASE_SERVICE_ROLE_KEY` ở client hoặc trong file có `"use client"`.
- Policy tối thiểu:
  - `images`: user đã đăng nhập được `select` (trừ `deleted_at is not null`); `insert` với `created_by = auth.uid()`; `update` cho staff/admin; xoá cứng chỉ admin.
  - `shares`: staff tạo/sửa link của mình; trang `/s/[token]` đọc qua server bằng service role, kiểm tra `expires_at`, và **chỉ trả về các trường công khai** (code, kích thước, đường dẫn ảnh đã ký).
- Thay đổi schema **chỉ qua migration** trong `supabase/migrations/`. Không sửa migration đã chạy; tạo migration mới.
- Bucket ảnh **private**; luôn dùng signed URL (thumb: 1 giờ, tải gốc: 5 phút).
- Xoá ảnh = xoá mềm (`deleted_at`). Job dọn file storage sau 30 ngày (phase 2).
- Query danh sách: phân trang bằng **cursor** (`posted_at desc, id desc`), không dùng `offset` cho infinite scroll. Mỗi trang 48 ảnh.
- Chỉ `select` các cột cần thiết cho view (Grid không cần `ocr_text`, `note`).

## 6. Bộ lọc — quy tắc nghiệp vụ

- Toàn bộ logic dựng query lọc nằm ở `lib/filters/build-query.ts`, có unit test cho từng điều kiện.
- Màu: `any` → `colors && $1`; `all` → `colors @> $1`.
- Kích thước chính xác (luôn `rotate=true`): `(w = W and h = H) OR (w = H and h = W)`.
- Kích thước trong khoảng: `(w between Wmin and Wmax and h between Hmin and Hmax) OR (w between Hmin and Hmax and h between Wmin and Wmax)`; đầu nào bỏ trống thì bỏ điều kiện đó, khoảng ngược được đảo lại.
- Tìm kiếm text: không phân biệt hoa thường **và không phân biệt dấu** (dùng `unaccent`), khớp tiền tố mã (`TD-12` → `TD-12%`).
- Ngày: lưu `date`, hiển thị `dd/MM/yyyy`, xử lý múi giờ `Asia/Ho_Chi_Minh`.

## 7. Upload, OCR, màu

- Validate file ở **cả client và server**: MIME thật (đọc magic bytes), dung lượng ≤ 25MB, số lượng ≤ 200/lần.
- Bản "gốc" lưu trữ: sharp thu về tối đa **3000px** cạnh dài, **JPEG q85** (mọi định dạng, kể cả HEIC/PNG/WebP; nền trong suốt → trắng), xoá EXIF/GPS. Không giữ file gốc nặng từ máy ảnh.
- Thumbnail và medium tạo ở server (sharp, WebP, quality 80). Không tin kích thước pixel do client gửi.
- OCR và trích màu chạy trong **Web Worker**, tối đa 3 ảnh song song, không block UI.
- OCR/màu chỉ **gợi ý**: lỗi OCR không được chặn việc lưu ảnh. Ghi `ocr_status`, `ocr_confidence`.
- `parse-size.ts` và `match-color.ts` là hàm thuần (pure), có unit test với ≥ 20 case thực tế (bao gồm OCR đọc nhầm `O`→`0`, `l`→`1`, có/không đơn vị, mm/m/cm).
- AI vision OCR (OpenAI, `src/lib/ocr/ai-vision.ts`): gọi từ server, giới hạn 300 request/phút/user (đủ 1 lượt 200 ảnh; vượt thì client tự dùng Tesseract), ảnh gửi đi là JPEG đã resize ≤ 1280px, prompt yêu cầu trả **JSON** và validate bằng zod. Không gửi ảnh khi feature flag tắt.

## 8. Bảo mật

- Mọi Server Action kiểm tra session + role trước khi thao tác.
- Token link chia sẻ: `crypto.randomBytes(16)` → base64url. Không dùng ID tuần tự trong URL công khai.
- Không log URL đã ký, token, hay key ra console/production log.
- Header bảo mật: CSP theo từng request với nonce (`src/proxy.ts`, `src/lib/security/csp.ts`, không `'unsafe-inline'` cho script); `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin` trong `next.config`.
- Trang `/s/[token]` có `noindex`.

## 9. Hiệu năng

- Lưới ảnh dùng virtualization khi > 100 item.
- Thumbnail lazy-load, có blurhash placeholder, đặt sẵn `width/height` để không giật layout (CLS ≈ 0).
- Debounce tìm kiếm 250ms; huỷ request cũ (AbortController / TanStack Query tự huỷ).
- Facet count tính bằng 1 RPC Postgres, không gọi N query.
- ZIP tạo bằng stream (`client-zip`), không gom toàn bộ ảnh vào bộ nhớ.
- Mục tiêu: LCP < 2.5s trên màn thư viện, lọc trả kết quả < 300ms với 20.000 ảnh.

## 10. Xử lý lỗi & UX

- Không nuốt lỗi im lặng. Lỗi người dùng thấy được: toast tiếng Việt ngắn gọn + cách khắc phục. Lỗi kỹ thuật: log ở server.
- Mọi thao tác > 300ms có trạng thái loading; thao tác xoá có xác nhận; thao tác hàng loạt có progress.
- Optimistic update cho sửa thông tin ảnh, rollback khi lỗi.
- Cảnh báo `beforeunload` khi đang có ảnh upload dở.
- localStorage (chế độ xem, cỡ ảnh) luôn bọc try/catch.

## 11. Testing

- Unit (Vitest): `parse-size`, `match-color`, `build-query`, `generate-code`, zod schemas.
- E2E (Playwright) bắt buộc cho 4 luồng: đăng nhập → upload 2 ảnh → lọc theo màu + kích thước → chọn & tạo link chia sẻ → mở link ở context ẩn danh.
- Đặt fixture ảnh mẫu có chữ kích thước trong `tests/fixtures/`.

## 12. Git

- Conventional Commits: `feat:`, `fix:`, `refactor:`, `chore:`, `test:`, `docs:`.
- Mỗi commit một thay đổi có ý nghĩa; không commit `.env*`, ảnh thật của khách hàng.
- Nhánh: `feat/<ten-tinh-nang>` (phiên Claude Code trên cloud dùng nhánh `claude/*` được giao). Không push thẳng `main`.

## 13. Những điều KHÔNG được làm

- ❌ Dùng service role key ở client.
- ❌ Lưu ảnh public hoặc lộ đường dẫn storage gốc.
- ❌ Tự động lưu kết quả OCR mà không cho user xem lại.
- ❌ Áp filter/màu lên ảnh đá (làm sai màu thật).
- ❌ Dùng `offset` cho infinite scroll, `any`, `transition-all`, hex hardcode.
- ❌ Thêm thư viện UI khác ngoài shadcn/Base UI (`@base-ui/react`).
- ❌ Đổi tên/xoá cột DB mà không có migration và không hỏi.
