/**
 * ĐĂNG NHẬP GOOGLE / FACEBOOK — cần Client ID riêng của bạn
 * ================================================================
 * Đây là yêu cầu bắt buộc từ Google/Meta (không có cách nào bỏ qua, kể cả app
 * thật trên store cũng phải làm bước này). Nhưng chỉ mất ~10-15 phút:
 *
 * GOOGLE (miễn phí, làm trên Google Cloud Console):
 *  1. Vào https://console.cloud.google.com/apis/credentials
 *  2. Tạo project mới (hoặc chọn project có sẵn)
 *  3. "Create Credentials" > "OAuth client ID"
 *  4. Chọn loại "Android" -> điền package name: com.eventhub.app
 *     (lấy SHA-1 bằng lệnh: keytool -keystore ~/.android/debug.keystore
 *      -list -v -alias androiddebugkey -storepass android -keypass android)
 *  5. Cũng tạo thêm 1 client loại "Web application" (dùng cho Expo Go)
 *  6. Copy Client ID của bản "Web application" vào GOOGLE_WEB_CLIENT_ID bên dưới
 *
 * FACEBOOK (miễn phí, làm trên Meta for Developers):
 *  1. Vào https://developers.facebook.com/apps -> Create App -> Consumer
 *  2. Thêm sản phẩm "Facebook Login" -> chọn nền tảng Android/khác
 *  3. Copy App ID vào FACEBOOK_APP_ID bên dưới
 *
 * Sau khi điền xong, restart `npx expo start -c`. Nếu để trống, nút Google/Facebook
 * sẽ hiện thông báo hướng dẫn thay vì bị đứng im như trước.
 */
export const GOOGLE_WEB_CLIENT_ID = ""; // ví dụ: "123456789-abc.apps.googleusercontent.com"
export const FACEBOOK_APP_ID = ""; // ví dụ: "1234567890123456"
