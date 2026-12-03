const nodemailer = require("nodemailer");

let transporterPromise = null;
let usingEthereal = false;

/**
 * Lấy transporter gửi email, khởi tạo 1 lần và tái sử dụng.
 *
 * - Nếu có SMTP_HOST/SMTP_USER/SMTP_PASS trong biến môi trường (.env) -> dùng SMTP thật
 *   (Gmail App Password, SendGrid, Mailgun... đều dùng được qua chuẩn SMTP).
 * - Nếu KHÔNG có -> tự tạo tài khoản Ethereal (https://ethereal.email) MIỄN PHÍ, KHÔNG CẦN ĐĂNG KÝ.
 *   Email vẫn được gửi đi thật sự qua SMTP thật của Ethereal, chỉ khác là hộp thư đích
 *   là hộp thư ảo — bạn xem nội dung qua link preview in ra console, không rơi vào hộp thư người nhận thật.
 *   Đây là cách tiêu chuẩn để test luồng gửi email mà không cần tài khoản email thật.
 */
function getTransporter() {
  if (transporterPromise) return transporterPromise;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    console.log(`📧 Dùng SMTP thật: ${process.env.SMTP_HOST}`);
    transporterPromise = Promise.resolve(
      nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })
    );
  } else {
    usingEthereal = true;
    console.log("📧 Chưa cấu hình SMTP thật trong .env -> tự tạo hộp thư test Ethereal (miễn phí, không cần đăng ký)...");
    transporterPromise = nodemailer.createTestAccount().then((account) => {
      console.log(`📧 Đã tạo hộp thư test Ethereal: ${account.user}`);
      return nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: { user: account.user, pass: account.pass },
      });
    });
  }

  return transporterPromise;
}

/**
 * Gửi email thật. Trả về { success, previewUrl } — previewUrl chỉ có khi dùng Ethereal (dev),
 * cho phép xem email đã gửi trông như thế nào ngay trên trình duyệt mà không cần hộp thư thật.
 */
async function sendMail({ to, subject, html, text }) {
  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: '"EventHub" <no-reply@eventhub.app>',
      to,
      subject,
      text: text || html?.replace(/<[^>]+>/g, ""),
      html,
    });

    const previewUrl = usingEthereal ? nodemailer.getTestMessageUrl(info) : null;
    if (previewUrl) {
      console.log(`📧 Email đã "gửi" (chế độ test) — xem tại: ${previewUrl}`);
    } else {
      console.log(`📧 Email đã gửi thật tới ${to}`);
    }
    return { success: true, previewUrl };
  } catch (err) {
    console.error("📧 Gửi email thất bại:", err.message);
    return { success: false, error: err.message };
  }
}

function otpEmailHtml(otp) {
  return `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #eee; border-radius: 12px;">
      <h2 style="color: #5669FF;">EventHub</h2>
      <p>Mã xác minh đặt lại mật khẩu của bạn là:</p>
      <div style="font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #120D26; margin: 16px 0;">${otp}</div>
      <p style="color: #747688; font-size: 13px;">Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>
    </div>
  `;
}

module.exports = { sendMail, otpEmailHtml };
