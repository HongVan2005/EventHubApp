const express = require("express");
const router = express.Router();
const db = require("../db");
const { optionalAuth, requireAuth } = require("../middleware/auth");

// GET /api/organizers/me — kiểm tra user hiện tại đã là organizer chưa
router.get("/me", requireAuth, (req, res) => {
  db.get(
    `SELECT o.*, u.profile_pic_url as avatar
     FROM organizers o JOIN users u ON u.id = o.user_id
     WHERE o.user_id = ?`,
    [req.user.id],
    (err, organizer) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ organizer: organizer || null });
    }
  );
});

// POST /api/organizers/become — tự đăng ký trở thành nhà tổ chức
router.post("/become", requireAuth, (req, res) => {
  db.get("SELECT * FROM organizers WHERE user_id = ?", [req.user.id], (err, existing) => {
    if (existing) return res.json({ message: "Bạn đã là nhà tổ chức rồi", organizer: existing });

    db.get("SELECT full_name FROM users WHERE id = ?", [req.user.id], (e2, user) => {
      const id = "org-" + Date.now();
      db.run(
        "INSERT INTO organizers (id, user_id, organizer_name, bio) VALUES (?, ?, ?, ?)",
        [id, req.user.id, user.full_name, ""],
        (e3) => {
          if (e3) return res.status(500).json({ error: e3.message });
          db.get("SELECT * FROM organizers WHERE id = ?", [id], (e4, organizer) => {
            res.json({ message: "Chúc mừng! Bạn đã trở thành nhà tổ chức.", organizer });
          });
        }
      );
    });
  });
});

// GET /api/organizers/:id — profile + events + reviews
router.get("/:id", optionalAuth, (req, res) => {
  // Trước đây chỉ SELECT * FROM organizers, bảng này không có cột ảnh đại diện,
  // nên frontend phải tự gán cứng 1 link ảnh stock cố định cho MỌI organizer.
  // Giờ JOIN sang bảng users để lấy đúng profile_pic_url thật của người đó.
  const sql = `
    SELECT o.*, u.profile_pic_url as avatar
    FROM organizers o JOIN users u ON u.id = o.user_id
    WHERE o.id = ?
  `;
  db.get(sql, [req.params.id], (err, organizer) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!organizer) return res.status(404).json({ error: "Organizer not found" });

    db.all("SELECT * FROM events WHERE host_id = ? ORDER BY start_time ASC", [req.params.id], (e2, events) => {
      const reviewSql = `
        SELECT r.*, u.full_name, u.profile_pic_url
        FROM reviews r JOIN users u ON r.user_id = u.id
        WHERE r.organizer_id = ? ORDER BY r.created_at DESC
      `;
      db.all(reviewSql, [req.params.id], (e3, reviews) => {
        const avgRating = reviews.length
          ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
          : 0;

        if (!req.user) {
          return res.json({ organizer, events, reviews, avg_rating: avgRating, is_following: false });
        }
        db.get(
          "SELECT id FROM follows WHERE user_id = ? AND organizer_id = ?",
          [req.user.id, req.params.id],
          (e4, follow) => {
            res.json({ organizer, events, reviews, avg_rating: avgRating, is_following: !!follow });
          }
        );
      });
    });
  });
});

// POST /api/organizers/:id/reviews — add a review
router.post("/:id/reviews", requireAuth, (req, res) => {
  const { rating, comment } = req.body;
  const ratingNum = Number(rating);
  if (!rating || !Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ error: "rating phải là số nguyên từ 1 đến 5" });
  }
  const id = "rv-" + Date.now();
  db.run(
    "INSERT INTO reviews (id, organizer_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)",
    [id, req.params.id, req.user.id, ratingNum, (comment || "").trim()],
    (err) => {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ message: "Review added successfully" });
    }
  );
});

module.exports = router;
