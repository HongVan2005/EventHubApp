const rateLimit = require("express-rate-limit");

// Đăng nhập/đăng ký: tối đa 8 lần thử / 15 phút / IP — chống brute-force mật khẩu
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Quá nhiều lần thử. Vui lòng đợi vài phút rồi thử lại." },
});

// Quên mật khẩu: tối đa 3 lần yêu cầu OTP / 15 phút / IP — tránh spam gửi OTP
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Bạn yêu cầu mã OTP quá nhiều lần. Vui lòng đợi vài phút rồi thử lại." },
});

module.exports = { authLimiter, otpLimiter };
