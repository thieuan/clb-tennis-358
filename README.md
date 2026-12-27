# CLB Tennis 358 — Sân HVCT Hà Đông

Website quản lý **CLB Tennis 358** (Sân Học viện Chính trị Hà Đông): https://clb-tennis-358.thieuan85.workers.dev/  
- **Lịch đánh cố định**: Thứ 3 (`Sân 4`, `20:00–22:00`, hệ số `1`), Thứ 5 (`Sân 3`, `20:00–22:00`, hệ số `1`), Chủ Nhật (`Sân 3`, `19:00–22:00`, hệ số `1.5`).
- **Trang chủ dạng Landing Page**: Ảnh hoạt động CLB Tennis 358 nổi bật ngay đầu trang kèm Lightbox phóng to.
- **Sổ quỹ & Hóa đơn theo quý**: Tự động kết chuyển số dư tồn từ quý trước, công khai thu từng thành viên, chi tiết khoản chi (Sân, Nước T0/T1/T2, Bóng, Chi khác) và lưu ảnh **Hóa đơn & Chứng từ** ngay theo từng quý.
- **Thành viên & In/Out theo quý**: Quản lý trực tiếp trên **Google Sheets** (không cần trang Admin phức tạp).
- **Điểm danh nhanh T3 / T5 / CN**: Thành viên tự bấm **Đi đánh / Bận** trên điện thoại (đồng bộ về tab `Attendance` qua **Google Apps Script**).

---

## 1. Chạy thử trên máy cá nhân (Local)

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`. Khi chưa cấu hình Google Sheets, web tự động hiển thị dữ liệu thật đã import sẵn (`2026 Q2`, `2026 Q3`, `2026 Q4`) để kiểm tra ngay.

---

## 2. Thiết lập Database Google Sheets (3 phút)

1. Mở [Google Drive](https://drive.google.com) và tải lên file mẫu đã chuẩn hóa sẵn dữ liệu:
   `templates/clb-tennis-358-google-sheets.xlsx`
2. Mở file đó bằng **Google Sheets** → chọn **Tệp (File) → Lưu dưới dạng Google Trang tính (Save as Google Sheets)**.
3. Bấm **Chia sẻ (Share)** → đổi quyền truy cập chung thành **Bất kỳ ai có đường liên kết — Người xem (Anyone with the link: Viewer)**.
4. Copy **Sheet ID** từ thanh địa chỉ trình duyệt:
   `https://docs.google.com/spreadsheets/d/<SHEET_ID>/edit`
5. *(Tùy chọn cho Điểm danh trực tiếp)*: Trong Google Sheets, vào **Tiện ích mở rộng (Extensions) → Apps Script**, dán toàn bộ nội dung file `apps-script/Code.gs`, bấm **Lưu**, rồi bấm **Triển khai (Deploy) → Tùy chọn triển khai mới → Ứng dụng web**:
   - **Thực thi dưới tên**: Tôi (Me)
   - **Ai có quyền truy cập**: Bất kỳ ai (Anyone)
   - Copy **URL Web App**.

---

## 3. Deploy tự động lên Cloudflare Pages từ GitHub

1. Push repository này lên GitHub.
2. Vào **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Chọn repository `clb-tennis-358` với cấu hình build:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Thêm **Environment variables** (biến môi trường):
   - `VITE_GOOGLE_SHEET_ID` = `<SHEET_ID>`
   - `VITE_APPS_SCRIPT_URL` = `<URL Web App của Apps Script>`
5. Bấm **Save and Deploy**. Mỗi lần push lên GitHub, Cloudflare Pages sẽ tự động build và cập nhật website!

---

## 4. Cách Thủ quỹ thêm quý mới (vd: `2027 Q1`)

- Mở Google Sheets của CLB:
  - Tab **`Quarterly_Fund`**: Thêm các dòng cho `2027 Q1` (chọn `IN` hoặc `OUT`, tích `1` ở các cột `t3`, `t5`, `cn`, điều chỉnh `expected_vnd`, `paid_vnd`, `note`).
  - Tab **`Expenses`**: Thêm các khoản chi (`Chi Tiền Sân HVCT`, `Chi Tiền Nước T0/T1/T2`, `Bóng`, `Chi khác`). **Không cần nhập tay tồn đầu quý** — website tự động lấy số dư cuối quý trước chuyển sang!
