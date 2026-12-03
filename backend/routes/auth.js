const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const db = require("../db");
const {
  requireAuth,
  signAccessToken,
  generateRefreshToken,
  refreshTokenExpiryDate,
} = require("../middleware/auth");
const { authLimiter, otpLimiter } = require("../middleware/rateLimiter");
const { sendMail, otpEmailHtml } = require("../utils/mailer");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(u) {
  if (!u) return null;
  const { password, ...rest } = u;
  return rest;
}

// Tạo cặp access + refresh token, lưu refresh token vào DB để có thể revoke sau này
function issueTokens(user, cb) {
  const accessToken = signAccessToken(user);
  const refreshToken = generateRefreshToken();
  const id = "rft-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);

  db.run(
    "INSERT INTO refresh_tokens (id, user_id, token, expires_at) VALUES (?, ?, ?, ?)",
    [id, user.id, refreshToken, refreshTokenExpiryDate()],
    (err) => cb(err, { accessToken, refreshToken })
  );
}

// POST /api/auth/signin
router.post("/signin", authLimiter, (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "email and password are required" });
  if (!EMAIL_REGEX.test(email)) return res.status(400).json({ error: "Định dạng email không hợp lệ" });

  db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(401).json({ error: "Invalid email or password" });

    const ok = bcrypt.compareSync(password, user.password);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });

    issueTokens(user, (e2, tokens) => {
      if (e2) return res.status(500).json({ error: e2.message });
      res.json({ message: "Sign in successful", ...tokens, user: publicUser(user) });
    });
  });
});

// POST /api/auth/signup
router.post("/signup", authLimiter, (req, res) => {
  const { full_name, email, password } = req.body;
  if (!full_name || !email || !password) {
    return res.status(400).json({ error: "full_name, email and password are required" });
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: "Định dạng email không hợp lệ" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Mật khẩu phải có ít nhất 6 ký tự" });
  }
  if (full_name.trim().length < 2) {
    return res.status(400).json({ error: "Họ tên quá ngắn" });
  }

  db.get("SELECT id FROM users WHERE email = ?", [email], (err, existing) => {
    if (err) return res.status(500).json({ error: err.message });
    if (existing) return res.status(409).json({ error: "Email already registered" });

    const id = "usr-" + Date.now();
    const hashed = bcrypt.hashSync(password, 8);

    db.run(
      "INSERT INTO users (id, full_name, email, password, profile_pic_url) VALUES (?, ?, ?, ?, ?)",
      [id, full_name.trim(), email, hashed, `https://i.pravatar.cc/150?u=${id}`],
      function (err) {
        if (err) return res.status(400).json({ error: err.message });
        db.get("SELECT * FROM users WHERE id = ?", [id], (err, user) => {
          issueTokens(user, (e2, tokens) => {
            if (e2) return res.status(500).json({ error: e2.message });
            res.json({ message: "Sign up successful", ...tokens, user: publicUser(user) });
          });
        });
      }
    );
  });
});

// POST /api/auth/refresh  { refreshToken } — cấp access token mới khi access token cũ hết hạn
router.post("/refresh", (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: "refreshToken is required" });

  db.get(
    "SELECT * FROM refresh_tokens WHERE token = ? AND revoked = 0",
    [refreshToken],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(401).json({ error: "Refresh token không hợp lệ, vui lòng đăng nhập lại" });
      if (new Date(row.expires_at) < new Date()) {
        return res.status(401).json({ error: "Refresh token đã hết hạn, vui lòng đăng nhập lại" });
      }

      db.get("SELECT * FROM users WHERE id = ?", [row.user_id], (e2, user) => {
        if (!user) return res.status(401).json({ error: "Tài khoản không còn tồn tại" });
        const accessToken = signAccessToken(user);
        res.json({ accessToken, user: publicUser(user) });
      });
    }
  );
});

// POST /api/auth/logout  { refreshToken } — thu hồi refresh token (đăng xuất thật, không dùng lại được)
router.post("/logout", (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.json({ message: "Đã đăng xuất" }); // không có gì để revoke, vẫn coi là OK
  db.run("UPDATE refresh_tokens SET revoked = 1 WHERE token = ?", [refreshToken], () => {
    res.json({ message: "Đã đăng xuất" });
  });
});

// POST /api/auth/verify-otp  { email, code }
router.post("/verify-otp", (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) return res.status(400).json({ success: false, error: "email và code là bắt buộc" });

  db.get(
    "SELECT * FROM password_resets WHERE email = ? AND otp_code = ? AND used = 0 ORDER BY created_at DESC LIMIT 1",
    [email, code],
    (err, row) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      if (!row) return res.status(400).json({ success: false, error: "Mã OTP không đúng." });
      if (new Date(row.expires_at) < new Date()) {
        return res.status(400).json({ success: false, error: "Mã OTP đã hết hạn, vui lòng yêu cầu mã mới." });
      }
      db.run("UPDATE password_resets SET verified = 1 WHERE id = ?", [row.id], (e2) => {
        if (e2) return res.status(500).json({ success: false, error: e2.message });
        res.json({ success: true, message: "Xác minh OTP thành công", resetId: row.id });
      });
    }
  );
});

// POST /api/auth/reset-password  { email } — sinh OTP thật, lưu DB, hạn 10 phút, GỬI EMAIL THẬT
router.post("/reset-password", otpLimiter, (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "email is required" });

  db.get("SELECT id FROM users WHERE email = ?", [email], async (err, user) => {
    if (!user) return res.status(404).json({ error: "Không tìm thấy tài khoản với email này" });

    const otp = String(Math.floor(1000 + Math.random() * 9000));
    const id = "reset-" + Date.now();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // hạn 10 phút

    db.run(
      "INSERT INTO password_resets (id, email, otp_code, expires_at) VALUES (?, ?, ?, ?)",
      [id, email, otp, expiresAt],
      async (e2) => {
        if (e2) return res.status(500).json({ error: e2.message });

        const mailResult = await sendMail({
          to: email,
          subject: "Mã xác minh đặt lại mật khẩu EventHub",
          html: otpEmailHtml(otp),
        });

        const response = { message: `Mã xác minh đã được gửi tới ${email}` };
        if (mailResult.previewUrl) {
          // Chế độ test (chưa cấu hình SMTP thật) -> trả link xem email để tiện kiểm tra trên điện thoại
          response.emailPreviewUrl = mailResult.previewUrl;
        }
        if (process.env.NODE_ENV !== "production") {
          response.devOtp = otp; // dự phòng nếu không mở được link preview, xoá khi deploy thật
        }
        res.json(response);
      }
    );
  });
});

// POST /api/auth/set-new-password  { email, code, new_password }
router.post("/set-new-password", (req, res) => {
  const { email, code, new_password } = req.body;
  if (!email || !code || !new_password) {
    return res.status(400).json({ error: "email, code và new_password là bắt buộc" });
  }
  if (new_password.length < 6) {
    return res.status(400).json({ error: "Mật khẩu mới phải có ít nhất 6 ký tự" });
  }

  db.get(
    "SELECT * FROM password_resets WHERE email = ? AND otp_code = ? AND verified = 1 AND used = 0 ORDER BY created_at DESC LIMIT 1",
    [email, code],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(400).json({ error: "Yêu cầu đặt lại mật khẩu không hợp lệ hoặc chưa xác minh OTP." });
      if (new Date(row.expires_at) < new Date()) {
        return res.status(400).json({ error: "Mã OTP đã hết hạn, vui lòng yêu cầu lại." });
      }

      const hashed = bcrypt.hashSync(new_password, 8);
      db.run("UPDATE users SET password = ? WHERE email = ?", [hashed, email], (e2) => {
        if (e2) return res.status(500).json({ error: e2.message });
        db.run("UPDATE password_resets SET used = 1 WHERE id = ?", [row.id]);
        res.json({ message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại." });
      });
    }
  );
});

// POST /api/auth/oauth — đăng nhập qua Google/Facebook, tạo tài khoản mới nếu chưa có
router.post("/oauth", (req, res) => {
  const { provider, email, full_name, avatar_url } = req.body;
  if (!email || !full_name) {
    return res.status(400).json({ error: "email và full_name là bắt buộc từ nhà cung cấp OAuth" });
  }

  db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });

    if (user) {
      return issueTokens(user, (e2, tokens) => {
        if (e2) return res.status(500).json({ error: e2.message });
        res.json({ message: `Đăng nhập bằng ${provider} thành công`, ...tokens, user: publicUser(user) });
      });
    }

    const id = "usr-" + Date.now();
    const randomPass = bcrypt.hashSync(Math.random().toString(36), 8);
    db.run(
      "INSERT INTO users (id, full_name, email, password, profile_pic_url) VALUES (?, ?, ?, ?, ?)",
      [id, full_name, email, randomPass, avatar_url || `https://i.pravatar.cc/150?u=${id}`],
      function (err2) {
        if (err2) return res.status(400).json({ error: err2.message });
        db.get("SELECT * FROM users WHERE id = ?", [id], (e3, newUser) => {
          issueTokens(newUser, (e4, tokens) => {
            if (e4) return res.status(500).json({ error: e4.message });
            res.json({ message: `Tạo tài khoản qua ${provider} thành công`, ...tokens, user: publicUser(newUser) });
          });
        });
      }
    );
  });
});

// PUT /api/auth/change-password — đổi mật khẩu khi đã đăng nhập (Settings screen)
router.put("/change-password", requireAuth, (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) {
    return res.status(400).json({ error: "current_password và new_password là bắt buộc" });
  }
  if (new_password.length < 6) {
    return res.status(400).json({ error: "Mật khẩu mới phải có ít nhất 6 ký tự" });
  }

  db.get("SELECT * FROM users WHERE id = ?", [req.user.id], (err, user) => {
    if (!user) return res.status(404).json({ error: "User not found" });
    const ok = bcrypt.compareSync(current_password, user.password);
    if (!ok) return res.status(401).json({ error: "Mật khẩu hiện tại không đúng" });

    const hashed = bcrypt.hashSync(new_password, 8);
    db.run("UPDATE users SET password = ? WHERE id = ?", [hashed, req.user.id], (e2) => {
      if (e2) return res.status(500).json({ error: e2.message });
      res.json({ message: "Đổi mật khẩu thành công" });
    });
  });
});

module.exports = router;
