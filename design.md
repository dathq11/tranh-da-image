# design.md — Thiết kế giao diện Stone Gallery

> Nguyên tắc chính: **ảnh là nhân vật chính**. Giao diện trung tính để màu đá hiện đúng; mọi thao tác tìm → chọn → gửi khách phải đi được trong ≤ 3 bước.

## 1. Nguyên tắc thiết kế

1. **Trung tính để không làm sai màu đá.** Nền xám rất nhạt/trắng, không dùng nền màu đậm sau ảnh. Ảnh không áp filter, không bo quá 8px.
2. **Tìm trước, xem sau.** Ô tìm kiếm và bộ lọc luôn trong tầm mắt; chọn bộ lọc xong bấm "Xem N kết quả" mới lọc (N đếm sẵn), cả desktop và mobile; kể cả ô tìm kiếm trong panel (Enter = Xem kết quả). Chip ✕ và "Xoá lọc" ngoài panel áp dụng ngay.
3. **Máy gợi ý, người quyết.** Mọi giá trị do OCR/màu tự động điền đều có dấu hiệu nhận biết và sửa được bằng 1 click.
4. **Hành động hàng loạt.** Chọn nhiều ảnh là thao tác hàng ngày, không phải tính năng ẩn.
5. **Mật độ vừa đủ.** Người dùng là nhân viên văn phòng dùng desktop là chính; ưu tiên hiển thị nhiều ảnh trên 1 màn hình.

## 2. Design tokens

Khai báo bằng CSS variables trong `globals.css` (Tailwind v4 `@theme`). **Không hardcode màu/khoảng cách trong component.**

### Màu
| Token | Light | Dark | Dùng cho |
|---|---|---|---|
| `--bg` | `#F7F7F5` | `#121212` | Nền app |
| `--surface` | `#FFFFFF` | `#1C1C1C` | Card, panel, bảng |
| `--surface-muted` | `#F0EFEC` | `#242424` | Hover row, nền ô ảnh khi đang tải |
| `--border` | `#E4E2DD` | `#2E2E2E` | Viền, divider |
| `--text` | `#1A1A1A` | `#EDEDED` | Chữ chính |
| `--text-muted` | `#6B6963` | `#9A9A9A` | Chữ phụ, metadata |
| `--primary` | `#24548A` | `#7FA6CF` | Nút chính, focus, trạng thái chọn (xanh chàm đá) |
| `--primary-fg` | `#FFFFFF` | `#0E1621` | Chữ trên primary |
| `--accent-auto` | `#7C5CFA` | `#A08BFF` | Badge "Tự động" (OCR/AI gợi ý) |
| `--success` | `#1F8A4C` | | Lưu thành công |
| `--warning` | `#B7791F` | | OCR tin cậy thấp, ảnh có thể trùng |
| `--danger` | `#C0392B` | | Lỗi, xoá |

Màu nhấn **không** dùng đỏ/vàng/nâu đậm để tránh lẫn với màu đá.

**Vì sao chọn xanh chàm `#24548A`** (OKLCH L 0.44 · C 0.10 · H 253):
- **Độ bão hoà vừa phải** (C ≈ 0.10, bằng một nửa xanh "tech" như `#2563EB`): đủ nhận diện nhưng không "nhuộm" cảm nhận màu đá bên cạnh.
- **Tông lạnh, bù màu với đá:** phần lớn đá là kem/be/nâu/vàng (tông ấm, hue 60–90°); xanh hue 253° gần như đối xứng nên làm màu đá ấm hiện đúng, không cạnh tranh.
- **Tương phản:** chữ trắng trên primary 7.75:1 (đạt AAA); primary trên nền `--bg` 7.2:1. Dark mode `#7FA6CF` trên `--surface` 6.7:1.
- **Không lẫn với dữ liệu:** đậm và bão hoà hơn swatch đá "Xanh dương" `#3E6B96`, khác hẳn swatch "Xanh lá"; trạng thái chọn luôn kèm dấu ✓ nên không phụ thuộc màu.
- **Cảm giác thương hiệu:** xanh chàm gợi sự tin cậy, cao cấp, hợp showroom vật liệu/nội thất; tránh xanh neon dễ trông như app công nghệ.

### Typography
- Font: **Be Vietnam Pro** (hỗ trợ dấu tiếng Việt tốt), fallback `system-ui`.
- Mã ảnh & kích thước: `font-variant-numeric: tabular-nums` (số thẳng cột).

| Token | Size / Line-height / Weight |
|---|---|
| `text-xs` | 12 / 16 / 400 — metadata, badge |
| `text-sm` | 14 / 20 / 400 — nội dung bảng, input |
| `text-base` | 16 / 24 / 400 — body |
| `text-lg` | 18 / 28 / 600 — tiêu đề panel |
| `text-xl` | 22 / 30 / 600 — tiêu đề trang |

### Spacing, bo góc, đổ bóng
- Thang spacing 4px: 4, 8, 12, 16, 24, 32, 48.
- Bo góc: `--radius-sm 6px` (input, chip), `--radius-md 8px` (card, ảnh), `--radius-lg 12px` (dialog).
- Shadow: chỉ dùng cho popover/dialog/SelectionBar. Card dùng viền 1px, không shadow.

### Motion
- 150ms `ease-out` cho hover/focus; 200ms cho mở panel/dialog. Tôn trọng `prefers-reduced-motion`.
- Không animate `all`; chỉ animate `opacity`, `transform`.

## 3. Layout tổng

```
┌──────────────────────────────────────────────────────────────────┐
│ Topbar: Logo | [🔍 Tìm mã, tên, mô tả…  ⌘K ]   [+ Tải ảnh lên] 👤 │
├────────────┬─────────────────────────────────────────────────────┤
│ Sidebar    │ Toolbar: 1.248 ảnh · [chip filter…] Xoá lọc          │
│ (nav 64px  │          Sắp xếp ▾      [⊞ Lưới | ☰ Bảng]  Cỡ ảnh ─○─ │
│  thu gọn)  ├───────────────┬─────────────────────────────────────┤
│ • Thư viện │ FilterPanel   │  Kết quả (Grid hoặc Table)           │
│ • Tải lên  │ 280px, cuộn   │                                      │
│ • Chia sẻ  │ riêng, thu gọn│                                      │
│ • Cài đặt  │ được          │                                      │
│            │               │                                      │
│            │               │  ┌ SelectionBar (khi có ảnh chọn) ┐  │
│            │               │  │ 5 ảnh đã chọn · Tải ZIP · Link │  │
└────────────┴───────────────┴─────────────────────────────────────┘
```

- Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`.
- **≥ lg:** FilterPanel cố định bên trái. **< lg:** FilterPanel thành **bottom sheet** (cao tối đa 90dvh, cuộn bên trong, không tự focus ô tìm để khỏi bật bàn phím), nút "Bộ lọc (3)" trên toolbar, có nút "Xem 128 kết quả" ở đáy sheet.
- Toolbar thư viện 3 hàng: (1) **lọc & hiển thị** — `Bộ lọc (N)` · Sắp xếp ▾ (điện thoại: chiếm phần còn lại) · [Lưới | Bảng] · ⚙ tuỳ chọn; (2) chip lọc đang áp dụng + "Xoá lọc"; (3) **"150 ảnh"** bên trái · **☐ Chọn tất cả (48 ảnh đã tải)** bên phải (chỉ ở Lưới).
- Sidebar nav chỉ icon + tooltip ở `lg`, mở rộng 220px ở `2xl`.
- **< lg (mobile/tablet):** ẩn sidebar, thay bằng **bottom nav** 4 mục (Thư viện, Tải lên, Chia sẻ, Cài đặt) có safe-area; topbar gọn: logo + nút tìm (mở Command) + avatar. SelectionBar nằm ngay trên bottom nav.

## 4. Màn Thư viện ảnh (màn chính)

### 4.1 Grid view (mặc định)
- Lưới responsive, "Cỡ ảnh" 2 mức (segmented trong ⚙): **Nhỏ** (ô tối thiểu 220px; điện thoại 2 cột) và **Lớn** (300px; điện thoại 1 cột). Mức S cũ đã bỏ vì trên điện thoại trông y hệt mức giữa; ai đã lưu S sẽ được đọc thành Nhỏ.
- Ảnh giữ tỉ lệ thật trong khung vuông `object-contain` trên nền `--surface-muted` (để không cắt mất phần tranh), có tuỳ chọn "Lấp đầy ô" (`object-cover`).
- **ImageCard:**
  ```
  ┌─────────────────────┐
  │ ☐               ⋯   │  ← checkbox & menu hiện khi hover/đã chọn
  │      [ ẢNH ]        │
  │                     │
  ├─────────────────────┤
  │ TD-000123     ●●●   │  ← mã (tabular) + tối đa 3 swatch màu
  │ 120 × 240 cm · Dọc  │  ← text-muted
  └─────────────────────┘
  ```
- Click ảnh → mở **Quick View** (dialog toàn màn hình, ←/→ chuyển ảnh, phím `Space` để chọn/bỏ chọn). Click mã → trang chi tiết.
- Shift+click để chọn một dải; `Ctrl/Cmd+A` chọn toàn bộ kết quả đã tải.
- Placeholder dùng blurhash, rồi fade-in thumbnail.

### 4.2 Table view
| ☐ | Ảnh (48px) | Mã | Màu | Kích thước (cm) | Hướng | Loại đá | Mô tả | Ngày đăng | Người đăng | ⋯ |
- Header dính, cột Mã & Ảnh dính trái khi cuộn ngang.
- Sắp xếp bằng click header (Mã, Kích thước, Ngày đăng).
- Cột Màu: swatch tròn 14px + tooltip tên màu.
- Ẩn/hiện cột (dropdown "Cột"), mật độ dòng: Gọn (40px) / Thường (56px).
- Hover dòng → hiện preview ảnh lớn 240px ở popover (delay 400ms).

### 4.3 Trạng thái
- **Đang tải trang:** skeleton đúng dạng card/row (12 item) + overlay spinner toàn màn ("Đang tải…", hiện sau ~200ms để chuyển trang nhanh không bị nháy). Trang chi tiết: "Đang tải ảnh…"; trang khách `/s/[token]`: "Đang tải bộ sưu tập…".
- **Đang tải từng ảnh:** thumbnail và ảnh lớn ở trang chi tiết hiện skeleton có vệt sáng quét ngang (trên nền blurhash nếu có) cho tới khi ảnh tải xong rồi fade-in 200ms; lỗi tải → icon "Không tải được ảnh".
- **Trống (chưa có ảnh):** minh hoạ + "Chưa có ảnh mẫu nào" + nút "Tải ảnh lên".
- **Không có kết quả:** "Không tìm thấy ảnh phù hợp" + liệt kê filter đang áp dụng + gợi ý "Tìm kích thước gần đúng (±10cm)" (chuyển 1 kích thước chính xác thành khoảng ±10cm) / "Xoá bộ lọc màu".
- **Lỗi mạng:** banner nhẹ trên đầu lưới + "Thử lại".

## 5. FilterPanel

Thứ tự theo tần suất dùng (từ trên xuống). Gọn là chính:
- Đầu panel (desktop): `Bộ lọc (N)` · nút **Thu gọn/Mở rộng tất cả nhóm** · nút **Ẩn bộ lọc** (ẩn cả panel, lưới ảnh rộng ra; mở lại bằng nút `Bộ lọc (N)` trên toolbar). Trạng thái ẩn/hiện nhớ trong localStorage. Trên điện thoại (Sheet) chỉ có nút thu gọn/mở rộng cạnh ô tìm.
- Mỗi nhóm thu gọn được, nhớ trạng thái; mặc định chỉ mở **Màu sắc** và **Kích thước**.
- Nhóm đang thu gọn mà có lọc thì hiện giá trị ngay trên dòng tiêu đề (vd `Màu sắc   Trắng, Xám`).

1. **Màu sắc**
   - Lưới 5 cột, swatch tròn 24px kèm tên nhỏ dưới, chọn nhiều (khi chọn: viền `--primary` dày quanh swatch + tên đậm màu primary, không đè dấu ✓ lên màu).
   - Toggle `Có bất kỳ màu` / `Có tất cả màu` chỉ hiện khi đã chọn ≥ 2 màu.
   - Có swatch "Đa sắc/Vân mây".
   - Ô tròn nét đứt "Chưa gắn màu" cuối lưới swatch (tìm ảnh còn thiếu màu để bổ sung).
2. **Kích thước**
   - Chip (mọi chip/segmented trong bộ lọc) khi chọn đổi sang nền `--primary` chữ trắng cho dễ nhận biết. Chip preset nhỏ (lấy từ 8 kích thước xuất hiện nhiều nhất trong DB, kèm số lượng): `60×120 (84)` `120×240 (52)` …
   - Segmented `Chính xác | Trong khoảng` trên cùng. Đổi chế độ thì xoá điều kiện của chế độ kia (không để lọc ẩn).
   - **Chính xác:** chỉ chọn chip preset (không có ô nhập tay). Khớp đúng kích thước, không sai số.
   - **Trong khoảng:** `Rộng [Từ] – [Đến] cm`, `Cao [Từ] – [Đến] cm`; bỏ trống 1 ô = không giới hạn; áp dụng khi rời ô/Enter. Chip: `Rộng 100–150, Cao ≥ 200 cm`.
   - Không có sai số ±cm (đã bỏ theo yêu cầu khách).
   - Chip nét đứt "Chưa có kích thước" cuối hàng chip (tìm ảnh còn thiếu kích thước để bổ sung).
   - Luôn tìm cả 2 chiều (chọn 297×196 ra cả ảnh ghi 196×297), không có ô tuỳ chọn xoay.
3. **Ngày đăng:** chip `Hôm nay` `7 ngày` `30 ngày` `Năm nay` + date range picker (định dạng dd/MM/yyyy).
4. **Loại đá:** checkbox list có ô tìm nếu > 8 mục.

Mỗi option hiển thị **số lượng kết quả** (facet count) khi khả thi. Số lượng cập nhật theo các filter khác.

Không có bộ lọc Tag (tag đã thành "Mô tả", tìm bằng ô search) và không có bộ lọc Hướng (đã bỏ); hướng Ngang/Dọc/Vuông vẫn hiện như thông tin trên thẻ, bảng và trang chi tiết.

**ActiveFilterChips** trên toolbar: `Màu: Xám, Trắng ✕` `KT: 120×240 ✕` `Rộng 100–150 cm ✕` `30 ngày ✕` · `Xoá lọc`.

## 6. Màn Tải ảnh lên

### Bước 1 — Dropzone
- Vùng lớn giữa màn: "Kéo thả ảnh vào đây hoặc **chọn ảnh**" · hỗ trợ dán (Ctrl+V) ảnh từ clipboard.
- Ghi chú: JPG, PNG, HEIC, WebP · tối đa 200 ảnh, 25MB/ảnh.

### Bước 2 — Bảng review (hiện ngay khi thả ảnh, xử lý chạy nền)
| ☐ | Ảnh | Mã | Màu | Kích thước | Loại đá | Mô tả | Ngày đăng | Trạng thái |
- Ô do máy điền (màu, kích thước) chỉ hiện giá trị đã điền, **không badge, không %, không viền cảnh báo, không chữ "Kiểm tra lại"**: ô đã có giá trị nghĩa là máy đã điền, người dùng sửa được ngay.
- Nhiều ứng viên kích thước → dropdown chọn nhanh.
- Cột Trạng thái: `Đang đọc…` (spinner) → `Sẵn sàng` → `Đang tải lên 45%` → `Đã lưu ✓` / `Lỗi — Thử lại`.
- Click thumbnail → panel bên phải xem ảnh lớn, **vùng OCR tìm thấy chữ được khoanh** để user đối chiếu.
- Thanh hành động khi chọn dòng: "Áp dụng cho N dòng: Loại đá ▾ · Màu ▾ · Mô tả ▾ · Ngày đăng ▾" — **dính (sticky) ngay dưới Topbar** khi cuộn bảng.
- Nút chính đáy phải: **Lưu tất cả (12)**; nút phụ: Huỷ.
- Lô upload sống ở layout `(app)`: chuyển sang trang khác trong app thì đọc/lưu **vẫn chạy tiếp**. Ngoài màn Tải lên hiện thẻ tiến trình (điện thoại: dưới Topbar, gọn 1 dòng; desktop: góc dưới phải): "Đang đọc N ảnh…" / "Đang lưu X/Y ảnh" + thanh tiến trình / "N ảnh chưa lưu được" / "N ảnh chờ bấm Lưu", bấm vào để quay lại. Lưu xong hết khi đang ở trang khác → toast + tự dọn lô. Đóng tab/tải lại trang khi còn ảnh chưa lưu → trình duyệt cảnh báo (dữ liệu chỉ nằm trong bộ nhớ).
- Mã tự sinh dạng `TD-000124`, sửa được; báo lỗi inline nếu trùng.

## 7. Chi tiết ảnh `/images/[code]`

```
┌───────────────────────────────┬──────────────────────┐
│                               │ TD-000123   [Sửa]    │
│      ẢNH LỚN (zoom/pan)       │ Màu  ● Xám ● Trắng   │
│                               │ KT   120 × 240 cm    │
│                               │ Hướng Dọc            │
│                               │ Loại  Marble         │
│                               │ Mô tả vân mây, bóng  │
│                               │ Ngày đăng 07/12/2026 │
│                               │ Người đăng Lan       │
│                               │ ──────────────────── │
│                               │ [⬇ Tải ảnh gốc]      │
│                               │ [⧉ Copy ảnh] [🔗 Chia sẻ]│
├───────────────────────────────┴──────────────────────┤
│ Ảnh tương tự (cùng màu, kích thước gần)  ▢ ▢ ▢ ▢ ▢ ▢ │
└──────────────────────────────────────────────────────┘
```
- Header trang: **← Thư viện ảnh** bên trái; **Chia sẻ** · **Xoá** bên phải (mọi kích thước màn hình).
- Nút **‹ ›** (ảnh trước/sau) nằm hai bên **trong vùng ảnh**, tròn 40px, ẩn ở đầu/cuối danh sách — tách xa nút **Sửa** để không bấm nhầm.
- **< lg:** ẩn bottom nav; thay bằng thanh cố định dưới cùng **[⬇ Tải ảnh gốc] [⧉ Copy ảnh]**. Bấm **Sửa** mở **bottom sheet** (cao tối đa 90dvh, cuộn được, Huỷ/Lưu dính đáy, không tự bật bàn phím); Lưu → đóng sheet, ở lại ảnh đang xem.
- **≥ lg:** Tải/Copy nằm trong panel bên phải; Sửa chuyển panel sang form ngay tại chỗ.
- Bảng màu trích xuất (`palette_hex`) hiển thị dạng dải nhỏ dưới ảnh.
- Phím tắt: `E` sửa, `D` tải, `C` copy ảnh, `←/→` ảnh trước/sau trong kết quả lọc.

## 8. SelectionBar & chia sẻ

- Chọn đúng 1 ảnh thì nút thành **Tải ảnh** và lưu thẳng file ảnh, không đóng ZIP (trang chia sẻ của khách cũng vậy khi link chỉ có 1 ảnh).
- **Tải ZIP luôn ra file `.jpg`**: ảnh gốc lưu sẵn là JPG (≤3000px); bản nhẹ 1600px (WebP) và ảnh cũ upload trước đây ở dạng WebP/PNG được đổi sang JPG ngay khi nén ZIP để mở được trên Zalo/Word/điện thoại cũ.
- Thanh nổi dính đáy, giữa, `--surface` + shadow, xuất hiện bằng slide-up 200ms khi có ≥ 1 ảnh được chọn.
- Nội dung: `5 ảnh đã chọn` · **Tải ZIP** · **Tạo link chia sẻ** · Copy ảnh (chỉ khi 1 ảnh) · Sửa hàng loạt · ✕ Bỏ chọn.
- **Dialog Tạo link:** tiêu đề (gợi ý "Mẫu đá gửi anh/chị …"), hạn dùng (7 / 30 ngày / Không hết hạn), cho phép tải ảnh (toggle). Sau khi tạo: ô link + nút **Copy** lớn, toast "Đã copy link — dán vào Zalo để gửi khách".

## 9. Trang chia sẻ cho khách `/s/[token]`

- Không có sidebar/nav nội bộ. Header: logo công ty + tiêu đề link.
- Grid ảnh lớn, dưới mỗi ảnh: mã + kích thước (không lộ người đăng, mô tả nội bộ).
- Lightbox xem ảnh lớn, vuốt trên mobile.
- Nút "Tải tất cả" (nếu cho phép). Link hết hạn → trang thông báo thân thiện.
- **Mobile-first** (khách mở từ Zalo trên điện thoại).

## 9b. Cài đặt `/settings`

- Admin thấy thêm thẻ **Người dùng** ở trên cùng: badge "N đang dùng", nút **Thêm người dùng**. Mỗi dòng: họ tên, "(bạn)", badge Quản trị/Nhân viên, badge "Đã khoá", email · lần đăng nhập cuối; nút Sửa (Dialog: họ tên + segmented Nhân viên/Quản trị), Đặt lại mật khẩu (Dialog, mật khẩu ngẫu nhiên 12 ký tự + nút copy), Khoá/Mở khoá (AlertDialog khi khoá). Không có xoá: khoá giữ lại ảnh và người đăng. Admin không tự bỏ quyền quản trị hay tự khoá được mình.
- Thẻ **Bảng màu chuẩn** và **Loại đá**, mỗi thẻ có badge đếm và nút **Thêm** ở góc phải.
- Admin: mỗi dòng có Sửa (Dialog) và Xoá (AlertDialog). Màu có thêm ↑/↓ để đổi thứ tự hiển thị trong bộ lọc và ô chọn màu; Dialog màu gồm tên + ô chọn màu + mã hex.
- Không xoá được mục đang có ảnh dùng: toast báo "Đang dùng cho N ảnh — …".
- Slug sinh từ tên khi tạo và không đổi về sau (ảnh và link lọc lưu slug); sửa chỉ đổi tên/màu hiển thị.
- Staff: chỉ xem (lưới swatch + chip loại đá).

## 10. Component (shadcn) sử dụng

Button, Input, Checkbox, Toggle Group (segmented), Badge, Dialog, Sheet, Drawer (mobile), Popover, Tooltip, Dropdown Menu, Command (⌘K), Calendar + Date range, Table, Skeleton, Toast (Base UI toast manager), Slider, Tabs, Scroll Area, Alert Dialog (xoá).

Component tự tạo: `ColorSwatch`, `ColorSwatchPicker`, `SizeRangeFilter`, `ImageCard`, `ImageThumb` (blurhash + lazy), `SelectionBar`, `Dropzone`, `UploadReviewTable`, `QuickView`, `ActiveFilterChips`.

## 11. Accessibility

- Contrast chữ ≥ 4.5:1; focus ring 2px `--primary` offset 2px trên mọi phần tử tương tác.
- Swatch màu luôn có **tên màu** (label/tooltip), không truyền đạt thông tin chỉ bằng màu.
- Toàn bộ thao tác chọn, lọc, Quick View dùng được bằng bàn phím. `alt` ảnh = `"{mã} – {màu} – {kích thước}"`.
- Touch target ≥ 44px trên màn cảm ứng (`pointer: coarse`), mọi trang. Checkbox hiện 20px, vùng chạm 48px.
- Tắt phóng to khi chạm 2 lần (`touch-action: manipulation`) để chạm nhanh vào checkbox/màu không làm iOS zoom trang; vẫn cho phép pinch-zoom.

## 12. Microcopy (tiếng Việt)

| Ngữ cảnh | Câu chữ |
|---|---|
| Placeholder tìm kiếm | Tìm theo mã, tên hoặc mô tả… |
| Badge gợi ý | ✦ Tự động |
| Lưu xong | Đã lưu 12 ảnh |
| Trùng mã | Mã này đã tồn tại |
| Ảnh có thể trùng | Ảnh này trông giống TD-000098. Vẫn lưu? |
| Xoá | Xoá ảnh TD-000123? Bạn có thể khôi phục trong 30 ngày. |
| Copy link | Đã copy link — dán vào Zalo để gửi khách |
