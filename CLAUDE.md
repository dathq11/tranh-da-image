@AGENTS.md

# CLAUDE.md — Stone Gallery (Quản lý ảnh mẫu tranh đá)

> Đây là file Claude Code tự đọc khi bắt đầu mỗi phiên. Hãy đọc thêm `design.md` (giao diện) và `rule.md` (quy tắc code) trước khi viết code.

## 1. Bối cảnh

Khách hàng là một công ty bán **tranh đá**. Nhân viên chụp ảnh mẫu đá rồi lưu vào máy tính. Khi khách hỏi mẫu, họ phải lục lại ảnh trong thư mục, mất nhiều thời gian và đôi khi không tìm được.

**Mục tiêu sản phẩm:** một web app nội bộ giúp:
1. Upload ảnh mẫu đá kèm thông tin **Mã (ID), Màu sắc, Kích thước, Ngày đăng**.
2. **Tự gợi ý** kích thước và màu sắc: OCR đọc kích thước in sẵn trên ảnh, phân tích màu chủ đạo của ảnh.
3. **Tìm lại ảnh trong vài giây** nhờ bộ lọc mạnh, xem dạng Table hoặc Grid/List.
4. **Gửi ảnh cho khách thật nhanh**: chọn nhiều ảnh → tải ZIP / copy ảnh / tạo link chia sẻ (gửi qua Zalo).

**Chỉ số thành công:** tìm đúng ảnh trong **dưới 10 giây**, upload và gắn thông tin 1 ảnh trong **dưới 20 giây** (khi OCR gợi ý đúng).

## 2. Người dùng & quyền

| Vai trò | Quyền |
|---|---|
| `admin` | Toàn quyền: quản lý user, danh mục màu/loại đá, xoá vĩnh viễn |
| `staff` | Upload, sửa thông tin, lọc/tìm, tạo link chia sẻ, xoá mềm ảnh của mình |
| Khách (không đăng nhập) | Chỉ xem trang chia sẻ `/s/[token]` (chỉ đọc, có hạn dùng) |

## 3. Tech stack (đã chốt — không tự đổi)

- **Framework:** Next.js 16 (App Router) + TypeScript (strict) + React Server Components — route guard dùng `src/proxy.ts` (Next 16 đổi `middleware` → `proxy`)
- **UI:** Tailwind CSS v4 + shadcn/ui (style `base-vega`, primitive **Base UI** `@base-ui/react`) + lucide-react icons
- **Responsive:** dùng chung 1 codebase cho desktop và mobile (mobile-first). < lg: bottom nav + Sheet; ≥ lg: sidebar + FilterPanel cố định
- **Bảng:** TanStack Table v8 · **Virtual list:** TanStack Virtual
- **State URL (bộ lọc):** `nuqs` (filter đồng bộ lên URL để copy link được)
- **Data fetching phía client:** TanStack Query
- **Form:** react-hook-form + zod
- **Backend:** Supabase (Postgres + Storage + Auth + RLS)
- **Xử lý ảnh:** `sharp` (server, tạo thumbnail/medium WebP) · `blurhash` (placeholder)
- **OCR mặc định khi bật `NEXT_PUBLIC_FEATURE_AI_OCR=true`:** OpenAI vision (mặc định `gpt-5.4-mini`, đổi bằng `OPENAI_OCR_MODEL`) qua Route Handler `api/ocr`, gọi bằng `fetch` tới Responses API (không thêm SDK), trả JSON kích thước — chạy tự động cho mọi ảnh
- **OCR dự phòng:** `tesseract.js` (chạy ở client, miễn phí) — dùng khi tắt flag hoặc gọi AI lỗi
- **Phân tích màu:** k-means trên ảnh thu nhỏ (client canvas) → map sang bảng màu chuẩn bằng khoảng cách màu ΔE (CIEDE2000) trong không gian Lab (`culori`)
- **ZIP:** `client-zip` (stream, không giữ hết vào RAM)
- **Test:** Vitest (unit) + Playwright (e2e luồng chính)
- **Package manager:** pnpm

## 4. Cấu trúc thư mục

```
src/
  app/
    (auth)/login/
    (app)/
      layout.tsx            # Sidebar + Topbar
      page.tsx              # Thư viện ảnh (màn chính)
      upload/page.tsx       # Upload hàng loạt + review
      images/[code]/page.tsx# Chi tiết ảnh
      shares/page.tsx       # Quản lý link chia sẻ
      settings/             # Danh mục màu, loại đá, người dùng (admin: thêm, đổi quyền, đặt lại mật khẩu, khoá)
    s/[token]/page.tsx      # Trang chia sẻ công khai cho khách
    api/
      ocr/route.ts          # OCR bằng AI vision (OpenAI) — sau feature flag
      download/route.ts     # Ký URL tải ảnh gốc
  components/
    ui/                     # shadcn (không sửa trực tiếp nếu không cần)
    gallery/                # ImageTable, ImageGrid, ImageCard, ViewToggle
    filters/                # FilterPanel, ColorFilter, SizeFilter, DateFilter, ActiveFilterChips
    upload/                 # Dropzone, UploadReviewTable, OcrBadge
    selection/              # SelectionBar (thanh hành động khi chọn nhiều ảnh)
  lib/
    supabase/               # client.ts, server.ts, proxy.ts (session refresh)
    ocr/                    # tesseract.ts, parse-size.ts, ai-vision.ts
    color/                  # extract-palette.ts, match-color.ts
    image/                  # process.ts (sharp), blurhash.ts
    filters/                # schema.ts (zod + nuqs parsers), build-query.ts
    code/                   # generate-code.ts (sinh mã ảnh)
  types/
supabase/
  migrations/               # SQL migrations (đánh số theo thời gian)
  seed.sql                  # Bảng màu chuẩn, loại đá mẫu
tests/
```

## 5. Mô hình dữ liệu

```sql
-- Bảng màu chuẩn (admin quản lý)
create table colors (
  slug text primary key,          -- 'trang', 'kem', 'xam', 'den', 'nau', 'vang', 'xanh-la', ...
  name_vi text not null,          -- 'Trắng', 'Kem/Be', ...
  hex text not null,              -- màu đại diện để hiển thị swatch & so ΔE
  sort int not null default 0
);

create table stone_types (        -- loại đá / dòng tranh (tuỳ chọn)
  slug text primary key,
  name_vi text not null
);

create table images (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,      -- Mã ảnh hiển thị, vd 'TD-000123' (tự sinh, sửa được)
  title text,
  storage_path text not null,     -- ảnh gốc
  thumb_path text not null,       -- WebP 400px
  medium_path text not null,      -- WebP 1600px
  blurhash text,
  px_width int, px_height int, file_size int, mime text,

  size_w_cm numeric(7,1),         -- kích thước sản phẩm (đơn vị chuẩn: cm)
  size_h_cm numeric(7,1),
  size_raw text,                  -- chuỗi gốc OCR đọc được, vd '120x240'
  orientation text generated always as (
    case when size_w_cm is null or size_h_cm is null then null
         when size_w_cm > size_h_cm then 'ngang'
         when size_w_cm < size_h_cm then 'doc'
         else 'vuong' end) stored,

  colors text[] not null default '{}',     -- slug màu (FK logic tới colors)
  palette_hex text[] not null default '{}',-- màu chủ đạo trích xuất (tối đa 5)
  stone_type text references stone_types(slug),
  tags text[] not null default '{}',
  note text,

  ocr_text text,
  ocr_status text not null default 'pending', -- pending|done|failed|skipped
  ocr_confidence real,
  phash text,                     -- perceptual hash để cảnh báo ảnh trùng (phase 2)

  posted_at date not null default current_date, -- "Ngày đăng" (sửa được)
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz          -- xoá mềm
);

create index on images using gin (colors);
create index on images using gin (tags);
create index on images (size_w_cm, size_h_cm);
create index on images (posted_at desc);
create index on images using gin (to_tsvector('simple', coalesce(code,'') || ' ' || coalesce(title,'') || ' ' || coalesce(note,'')));

create table shares (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,     -- ngẫu nhiên, ≥ 22 ký tự
  title text,
  image_ids uuid[] not null,
  allow_download boolean not null default true,
  expires_at timestamptz,         -- mặc định 30 ngày
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  view_count int not null default 0
);

create table profiles (
  id uuid primary key references auth.users(id),
  full_name text,
  role text not null default 'staff' check (role in ('admin','staff'))
);
```

**Storage:** bucket `stone-images` (private). Đường dẫn: `{yyyy}/{mm}/{image_id}/{original|thumb|medium}.{ext}`. Truy cập qua signed URL.

**Kích thước:** luôn lưu theo **cm**. Nếu OCR đọc ra mm (vd `1200x2400`, số > 400 hoặc có chữ `mm`) thì chia 10. Quy ước: **Rộng × Cao**.

## 6. Tính năng & thứ tự triển khai

### Phase 1 — MVP (làm trước)
1. **Setup:** Next.js, Tailwind, shadcn, Supabase client, migrations, seed bảng màu, auth email/password, proxy chặn route.
2. **Thư viện ảnh (màn chính):**
   - Chuyển đổi **Grid ↔ Table** (nhớ lựa chọn trong localStorage, có try/catch).
   - Grid: thumbnail + mã + swatch màu + kích thước. Table: cột Ảnh, Mã, Màu, Kích thước, Loại, Ngày đăng, Người đăng.
   - Infinite scroll (cursor theo `created_at, id` — "Mới nhất" = thời điểm upload), virtualized.
   - Sắp xếp: mới nhất, cũ nhất, mã A→Z, kích thước.
3. **Bộ lọc** (xem chi tiết UI ở `design.md`):
   - Tìm nhanh theo mã/tên/**mô tả** (cột `note`, mọi từ phải khớp, bỏ dấu) — ô search trên cùng FilterPanel (thuộc bản nháp: Enter hoặc "Xem kết quả" mới lọc). Ô ⌘K trên topbar lọc ngay.
   - Màu: chọn nhiều, chế độ **Có bất kỳ** (`&&`) / **Có tất cả** (`@>`).
   - Kích thước: 2 chế độ **Chính xác** (chỉ chip preset phổ biến) và **Trong khoảng** (Rộng từ–đến, Cao từ–đến, bỏ trống = không giới hạn). Luôn khớp cả W×H và H×W (không có tuỳ chọn xoay). Không có sai số ±cm (đã bỏ).
   - Ngày đăng: hôm nay, 7 ngày, 30 ngày, tuỳ chọn khoảng.
   - Loại đá. (Không có bộ lọc Tag: tag đã được thay bằng "Mô tả" tự do, tìm qua ô search; cột `tags` giữ lại nhưng không dùng.)
   - Chọn trong panel là **bản nháp**: chỉ áp dụng khi bấm **"Xem N kết quả"** (N đếm trước cho bản nháp); "Làm mới" chỉ bỏ chọn trong panel (bấm "Xem kết quả" mới áp dụng); đóng sheet bằng ✕ thì bỏ bản nháp. Mọi thứ trong panel (kể cả ô search) đều phải bấm "Xem kết quả" (hoặc Enter ở ô search). Chip ✕ và "Xoá lọc" trên thanh chip (ngoài panel) áp dụng ngay.
   - Mọi filter đồng bộ lên URL (`nuqs`) → copy link là ra đúng kết quả.
   - Hiển thị chip filter đang áp dụng + "Xoá lọc" + đếm số kết quả.
4. **Upload hàng loạt:**
   - Kéo-thả nhiều ảnh (tối đa 200/lần, ≤ 25MB/ảnh, JPG/PNG/HEIC/WebP).
   - Với mỗi ảnh, chạy song song (giới hạn 3 worker): trích màu → OCR → parse kích thước → điền gợi ý.
   - Bảng review: mỗi dòng 1 ảnh, sửa được Mã/Màu/Kích thước/Loại/Mô tả/Ngày đăng. Ô do máy gợi ý chỉ được điền sẵn (không badge, không %).
   - "Áp dụng cho các dòng đã chọn" (vd cùng loại đá, cùng ngày).
   - Lưu: upload ảnh → server dùng sharp nén bản gốc lưu trữ (≤3000px, JPEG q85) + tạo thumb/medium → insert DB. Có progress theo từng ảnh, retry khi lỗi.
5. **Chi tiết ảnh:** xem lớn (zoom), sửa thông tin, tải ảnh gốc, copy ảnh vào clipboard, "Ảnh tương tự" (cùng màu + kích thước gần).
6. **Chọn nhiều & gửi khách:** checkbox trên card/row, thanh SelectionBar dính đáy: **Tải ZIP**, **Copy link chia sẻ**, **Copy ảnh** (1 ảnh), Bỏ chọn. "Chọn tất cả" (cả Grid và Table) chỉ chọn ảnh đã tải theo bộ lọc hiện tại. Áp dụng/sửa/xoá bộ lọc thì **bỏ chọn hết**.
7. **Link chia sẻ:** tạo `/s/[token]` có hạn dùng, trang khách xem gallery đẹp, tải từng ảnh hoặc ZIP (nếu cho phép). Trang quản lý link: thu hồi, gia hạn, xem lượt xem.

### Phase 2
- ~~OCR bằng AI vision~~ — đã làm (OpenAI, tự động cho mọi ảnh khi bật flag, Tesseract là dự phòng).
- Cảnh báo ảnh trùng (pHash, khoảng cách Hamming ≤ 6).
- Sửa hàng loạt (bulk edit) trong Table.
- Bộ lọc đã lưu ("Mẫu xám 60×120").
- Lịch sử thay đổi (audit log).
- PWA để nhân viên upload từ điện thoại khi chụp.
- Upload **video** mẫu đá (đề xuất, chờ chốt): nén ở client trước khi upload (WebCodecs, cần thêm `mediabunny` — phải được đồng ý) về MP4 H.264 1080p (cạnh dài ≤ 1920), 30fps, ~4 Mbps + AAC 96k, tối đa 60 giây (~15 MB/30 s, ~31 MB/60 s, dưới giới hạn 50 MB/file của Supabase Free). Trình duyệt không nén được: nhận file gốc ≤ 50 MB. Không OCR (kích thước tự nhập); màu gợi ý từ 1 khung hình làm poster/thumbnail. Thư viện hiện ▶ + thời lượng; trang chi tiết/khách phát trực tiếp; ZIP gồm `.mp4`. Cần migration (loại media, thời lượng, đường dẫn video) và cân nhắc Supabase Pro vì dung lượng.

## 7. Logic OCR & phân loại tự động

**Parse kích thước** (`lib/ocr/parse-size.ts`) — viết unit test đầy đủ:
- Nhận dạng: `120x240`, `120 x 240`, `120X240`, `120*240`, `120×240`, `120 x 240 cm`, `1200x2400mm`, `1.2m x 2.4m`, `KT: 60x120`, `60-120` (chỉ khi có tiền tố KT/Size).
- **Nhãn chữ trên ảnh thật (cao trước, rộng sau):** `Cao 303. Rộng 346`, `Cao 197*Rộng 303`, cả lỗi gõ/OCR `Rông`, `Rong`, `Ca0`; và `Rộng 346 cao 303`. Kết quả luôn là **Rộng × Cao** (vd `Cao 268. Rộng 336` → 336 × 268).
- Lỗi OCR thường gặp: `×` đọc thành `%`/`+` (`297% (196%`), ký tự `%` cuối đọc thành số (`297% (1962` → ưu tiên 297 × 196), `O/l/I` trong số → `0/1` (giảm độ tin cậy).
- Chuẩn hoá về cm. Bỏ số nằm ngoài khoảng hợp lý 5–500 cm.
- Nhiều ứng viên → chọn cặp có confidence cao nhất (confidence **theo từng dòng** của Tesseract × trọng số mẫu), trả về tất cả để user chọn.
- Tesseract (`lib/ocr/tesseract.ts`): `eng`, LSTM, PSM 11 (sparse text), 3 worker. **Không dùng whitelist** vì cần đọc chữ `Cao/Rộng`. Tiền xử lý (`lib/ocr/preprocess.ts`, chạy trong Web Worker) theo lượt, dừng khi tìm được kích thước: (1) cả ảnh ≤1600px grayscale + giãn tương phản → (2) 40% phía dưới scale 2x → (3) 40% phía dưới, chỉ giữ chữ trắng (đảo màu).
- Tài nguyên Tesseract (worker, WASM core, `eng` traineddata) tải từ `cdn.jsdelivr.net` đúng phiên bản đã cài — CSP (tạo theo từng request kèm nonce trong `src/proxy.ts` → `src/lib/security/csp.ts`) đã cho phép host này và `'wasm-unsafe-eval'`.

- **AI OCR (OpenAI)** — khi `NEXT_PUBLIC_FEATURE_AI_OCR=true`: Web Worker thu ảnh về JPEG màu ≤1280px → `POST /api/ocr` (chỉ staff/admin, ≤3MB, 300 lần/phút/user) → `lib/ocr/ai-vision.ts` gọi Responses API với JSON schema `{size_text, width_cm, height_cm}` → `lib/ocr/ai-candidates.ts` cho `size_text` đi qua cùng `parse-size.ts` (số của model chỉ là dự phòng). Lỗi/429/503 → client tự chạy Tesseract. Không lưu `ocr_confidence` cho kết quả AI, UI không hiện %.

**Phân tích màu** (`lib/color/`):
- Thu nhỏ ảnh về ~150px, bỏ pixel gần trắng/đen tuyệt đối ở viền (nền/khung), k-means k=5.
- Map mỗi cluster tới màu chuẩn gần nhất theo ΔE2000; gợi ý các màu chiếm ≥ 15% diện tích (tối đa 3).
- Lưu `palette_hex` để hiển thị và phục vụ "ảnh tương tự".

**Nguyên tắc:** máy chỉ **gợi ý**, người dùng luôn xác nhận được trước khi lưu. Không bao giờ chặn upload vì OCR lỗi.

## 8. Biến môi trường

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # chỉ dùng ở server
OPENAI_API_KEY=                   # chỉ dùng ở server, khi bật AI OCR
OPENAI_OCR_MODEL=gpt-5.4-mini     # tuỳ chọn
NEXT_PUBLIC_FEATURE_AI_OCR=false  # true = OCR bằng GPT cho mọi ảnh
NEXT_PUBLIC_CODE_PREFIX=TD        # tiền tố mã ảnh
```

## 9. Lệnh thường dùng

```
pnpm dev              # chạy local
pnpm build            # build production
pnpm lint             # eslint
pnpm typecheck        # tsc --noEmit
pnpm test             # vitest
pnpm e2e              # playwright
supabase db reset     # reset DB local + seed
supabase gen types typescript --local > src/types/database.ts
```

## 10. Cách làm việc với Claude Code

- Làm **theo từng mục của Phase 1**, mỗi mục xong thì chạy `pnpm typecheck && pnpm lint && pnpm test` rồi mới sang mục tiếp.
- Trước khi làm một tính năng có UI, đọc mục tương ứng trong `design.md`.
- Tuân thủ `rule.md`. Nếu cần lệch khỏi stack/quy tắc, **hỏi trước**, không tự quyết.
- Sau mỗi migration mới: chạy lại `supabase gen types`.
- Ngôn ngữ giao diện: **tiếng Việt**. Code, tên biến, commit: tiếng Anh.
