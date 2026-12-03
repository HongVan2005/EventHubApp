const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireAuth, requireAdmin } = require("../middleware/auth");

router.use(requireAuth, requireAdmin);

// GET /api/admin/stats — số liệu tổng quan cho Dashboard
router.get("/stats", (req, res) => {
  const queries = {
    total_users: "SELECT COUNT(*) as n FROM users",
    total_events: "SELECT COUNT(*) as n FROM events",
    tickets_sold: "SELECT COALESCE(SUM(quantity), 0) as n FROM user_events WHERE status = 'ACTIVE'",
    gross_revenue: `
      SELECT COALESCE(SUM(e.price * ue.quantity), 0) as n
      FROM user_events ue JOIN events e ON ue.event_id = e.id
      WHERE ue.status = 'ACTIVE'
    `,
    total_organizers: "SELECT COUNT(*) as n FROM organizers",
    pending_invites: "SELECT COUNT(*) as n FROM notifications WHERE type = 'invite' AND status = 'PENDING'",
    new_contacts: "SELECT COUNT(*) as n FROM contact_messages WHERE status = 'NEW'",
  };
  const keys = Object.keys(queries);
  const result = {};
  let done = 0;
  let hadError = false;

  keys.forEach((key) => {
    db.get(queries[key], [], (err, row) => {
      if (err && !hadError) {
        hadError = true;
        return res.status(500).json({ error: err.message });
      }
      result[key] = row ? row.n : 0;
      done++;
      if (done === keys.length && !hadError) res.json({ stats: result });
    });
  });
});

// GET /api/admin/users — toàn bộ user (kèm role, thống kê nhanh)
router.get("/users", (req, res) => {
  db.all(
    `SELECT id, full_name, email, profile_pic_url, is_admin, following_count, followers_count, created_at
     FROM users ORDER BY created_at DESC`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ users: rows });
    }
  );
});

// PUT /api/admin/users/:id/toggle-admin
router.put("/users/:id/toggle-admin", (req, res) => {
  db.get("SELECT is_admin FROM users WHERE id = ?", [req.params.id], (err, user) => {
    if (!user) return res.status(404).json({ error: "User not found" });
    const newVal = user.is_admin ? 0 : 1;
    db.run("UPDATE users SET is_admin = ? WHERE id = ?", [newVal, req.params.id], (e2) => {
      if (e2) return res.status(500).json({ error: e2.message });
      res.json({ message: "Đã cập nhật quyền admin", is_admin: !!newVal });
    });
  });
});

// Promisified helpers dùng riêng cho thao tác cascade delete
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}
function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

// DELETE /api/admin/users/:id — xoá user, cascade dọn sạch dữ liệu liên quan để tránh lỗi khoá ngoại
router.delete("/users/:id", async (req, res) => {
  const userId = req.params.id;
  if (userId === req.user.id) {
    return res.status(400).json({ error: "Không thể tự xoá tài khoản của chính mình" });
  }

  try {
    const targetUser = await get("SELECT id FROM users WHERE id = ?", [userId]);
    if (!targetUser) return res.status(404).json({ error: "User not found" });

    // Nếu user này là organizer, xoá toàn bộ sự kiện + dữ liệu liên quan trước
    const organizer = await get("SELECT id FROM organizers WHERE user_id = ?", [userId]);
    if (organizer) {
      const events = await all("SELECT id FROM events WHERE host_id = ?", [organizer.id]);
      for (const ev of events) {
        await run("DELETE FROM user_events WHERE event_id = ?", [ev.id]);
        await run("DELETE FROM bookmarks WHERE event_id = ?", [ev.id]);
        await run("DELETE FROM notifications WHERE event_id = ?", [ev.id]);
        await run("DELETE FROM shares_invites WHERE event_id = ?", [ev.id]);
        await run("DELETE FROM events WHERE id = ?", [ev.id]);
      }
      await run("DELETE FROM reviews WHERE organizer_id = ?", [organizer.id]);
      await run("DELETE FROM follows WHERE organizer_id = ?", [organizer.id]);
      await run("DELETE FROM organizers WHERE id = ?", [organizer.id]);
    }

    // Dọn dữ liệu của chính user này (với vai trò người dùng thường)
    await run("DELETE FROM user_events WHERE user_id = ?", [userId]);
    await run("DELETE FROM bookmarks WHERE user_id = ?", [userId]);
    await run("DELETE FROM follows WHERE user_id = ?", [userId]);
    await run("DELETE FROM reviews WHERE user_id = ?", [userId]);
    await run("DELETE FROM notifications WHERE user_id = ?", [userId]);
    await run("DELETE FROM messages WHERE sender_id = ? OR recipient_id = ?", [userId, userId]);
    await run("DELETE FROM shares_invites WHERE sender_id = ? OR recipient_id = ?", [userId, userId]);
    await run("UPDATE contact_messages SET user_id = NULL WHERE user_id = ?", [userId]);

    await run("DELETE FROM users WHERE id = ?", [userId]);

    res.json({ message: "Đã xoá người dùng và toàn bộ dữ liệu liên quan" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/organizers — toàn bộ organizer
router.get("/organizers", (req, res) => {
  db.all("SELECT * FROM organizers ORDER BY followers_count DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ organizers: rows });
  });
});

// PUT /api/admin/contacts/:id/resolve — đánh dấu đã xử lý liên hệ
router.put("/contacts/:id/resolve", (req, res) => {
  db.run("UPDATE contact_messages SET status = 'RESOLVED' WHERE id = ?", [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Đã đánh dấu xử lý" });
  });
});

module.exports = router;
