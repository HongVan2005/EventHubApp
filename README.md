# EventHub — Full-stack (Expo + Express + SQLite + Socket.IO)

## BƯỚC 1 — Chạy Backend

```bash
cd backend
npm install
npm start
```

**Tài khoản demo** (mật khẩu `password123`, admin `admin123`):
- `ashfak@email.com` — user thường + đã là organizer (org-1)
- `david@email.com` — user thường + đã là organizer (org-2)
- `admin@eventhub.com` — admin

Admin Portal: `http://localhost:5000/admin/admin_portal.html`

## BƯỚC 2 — Sửa IP trong `src/config.js`

```js
const LAN_IP = "192.168.1.5"; // <-- đổi thành IP LAN thật của máy bạn
```

## BƯỚC 3 — Chạy app

```bash
npm install
npx expo install --fix
npx expo start -c
```

## Toàn bộ tính năng — backend thật, đã kiểm thử

**Xác thực:** đăng ký/đăng nhập (bcrypt+JWT), OAuth Google/Facebook (cần Client ID riêng, xem `src/oauthConfig.js`), **đặt lại mật khẩu thật** (OTP thật hạn 10 phút, đặt mật khẩu mới thật), đổi mật khẩu khi đã đăng nhập

**Sự kiện:** danh sách/chi tiết/mua vé, bookmark, search, filter theo category/giá/ngày (slider kéo thật), **tạo/sửa/xoá sự kiện ngay trong app** (đăng ký làm nhà tổ chức tại Profile → "Sự kiện")

**Vé điện tử:** mỗi vé có **mã QR thật**, nhà tổ chức **quét QR bằng camera thật** để check-in (chống check-in trùng, chỉ đúng chủ sự kiện mới check-in được)

**Bản đồ:** vệ tinh thật (Leaflet + Esri World Imagery, miễn phí không cần API key), marker theo toạ độ thật

**Realtime (Socket.IO):** lời mời, tin nhắn, follow mới, thông báo admin — **tự hiện ngay lập tức, không cần thoát vào lại màn hình** (đã kiểm thử bằng script client giả lập)

**Mạng xã hội:** follow/unfollow (số cập nhật tức thì), nhắn tin có auto-reply, mời bạn tham gia sự kiện, đánh giá nhà tổ chức

**Hồ sơ:** sửa avatar (upload ảnh thật), tên/giới thiệu/sở thích

**Admin Portal (web):** đăng nhập thật, dashboard số liệu thật, quản lý events/users/liên hệ, gửi thông báo hàng loạt

**Admin trong app di động:** đăng nhập bằng tài khoản admin (`admin@eventhub.com`) → mở Menu (3 gạch) → thấy card **"Admin Panel"** màu tím ngay đầu danh sách → có đủ: Dashboard số liệu, Quản lý sự kiện (tạo/sửa/xoá mọi sự kiện), Quản lý người dùng (cấp/thu quyền admin, xoá tài khoản), Liên hệ (xử lý Contact Us), Gửi thông báo hàng loạt. Tài khoản không phải admin sẽ không thấy card này.

**Bảo mật đã bổ sung:** chống brute-force đăng nhập (giới hạn 8 lần thử/15 phút/IP), chống spam yêu cầu OTP (3 lần/15 phút), validate email/mật khẩu khi đăng ký, validate giá vé/số lượng vé không âm, chặn giả mạo đánh giá (review) người khác, kiểm tra đúng quyền sở hữu khi sửa/xoá sự kiện, cascade-delete an toàn khi admin xoá tài khoản là nhà tổ chức.

**Refresh Token (mới):** access token giờ chỉ sống 15 phút thay vì 30 ngày (giảm rủi ro nếu token bị lộ). App tự động làm mới access token bằng refresh token khi hết hạn — hoàn toàn trong suốt với người dùng, không cần đăng nhập lại. Refresh token được lưu trong database nên có thể thu hồi khi đăng xuất (đã test: dùng lại refresh token sau khi logout sẽ bị từ chối).

**Gửi email thật (mới):** quên mật khẩu giờ gửi email OTP thật thay vì chỉ hiện trong app.
- **Mặc định (không cần cấu hình gì):** dùng Ethereal — hộp thư test miễn phí, không cần đăng ký. Email vẫn "gửi" thật qua SMTP thật, bạn xem nội dung qua link preview in ra trong terminal chạy backend (tìm dòng `📧 Email đã "gửi" (chế độ test) — xem tại: ...`).
- **Muốn gửi email thật tới hộp thư thật:** copy `backend/.env.example` thành `backend/.env`, điền thông tin Gmail App Password (hướng dẫn chi tiết ngay trong file, mất ~2 phút lấy).

## Nếu gặp lỗi

- Lệch version cảnh báo → `npx expo install --fix`
- Không tải được dữ liệu → kiểm tra backend đang chạy + đúng IP trong `src/config.js`
- Camera quét QR không hiện → cần cấp quyền camera khi app hỏi lần đầu
- Bản đồ không hiện → cần internet để tải tile ảnh vệ tinh
- Socket không kết nối (chấm đỏ thông báo không cập nhật realtime) → không ảnh hưởng chức năng chính, app vẫn hoạt động bình thường qua API thường, chỉ mất tính năng "tự động cập nhật ngay"
