const express = require("express");
const router = express.Router();
const db = require("../db");
const { optionalAuth, requireAuth, requireAdmin } = require("../middleware/auth");

// POST /api/contact — gửi liên hệ (không bắt buộc đăng nhập)
router.post("/", optionalAuth, (req, res) => {
  const { name, email, subject, content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: "content is required" });

  const id = "contact-" + Date.now();
  db.run(
    "INSERT INTO contact_messages (id, user_id, name, email, subject, content) VALUES (?, ?, ?, ?, ?, ?)",
    [id, req.user?.id || null, name || null, email || null, subject || null, content.trim()],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Đã gửi liên hệ, chúng tôi sẽ phản hồi sớm nhất." });
    }
  );
});

// GET /api/contact — admin xem toàn bộ liên hệ
router.get("/", requireAuth, requireAdmin, (req, res) => {
  db.all("SELECT * FROM contact_messages ORDER BY created_at DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ contacts: rows });
  });
});

module.exports = router;
