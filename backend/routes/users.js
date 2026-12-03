const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { emitToUser } = require("../socket");

function publicUser(u) {
  if (!u) return null;
  const { password, ...rest } = u;
  return rest;
}

// GET /api/users/profile/:id
router.get("/profile/:id", (req, res) => {
  db.get(
    "SELECT id, full_name, email, profile_pic_url, interests, about_me, following_count, followers_count, created_at FROM users WHERE id = ?",
    [req.params.id],
    (err, user) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!user) return res.status(404).json({ error: "User not found" });

      db.get("SELECT COUNT(*) as ticket_count FROM user_events WHERE user_id = ?", [req.params.id], (e2, row) => {
        res.json({ user: { ...user, ticket_count: row ? row.ticket_count : 0 } });
      });
    }
  );
});

// PUT /api/users/profile/:id — only the owner can edit their own profile
router.put("/profile/:id", requireAuth, (req, res) => {
  if (req.user.id !== req.params.id) return res.status(403).json({ error: "Not allowed to edit this profile" });
  const { full_name, interests, profile_pic_url, about_me } = req.body;
  db.run(
    "UPDATE users SET full_name = COALESCE(?, full_name), interests = COALESCE(?, interests), profile_pic_url = COALESCE(?, profile_pic_url), about_me = COALESCE(?, about_me) WHERE id = ?",
    [full_name, interests, profile_pic_url, about_me, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get(
        "SELECT id, full_name, email, profile_pic_url, interests, about_me, following_count, followers_count FROM users WHERE id = ?",
        [req.params.id],
        (e2, user) => {
          res.json({ message: "Profile updated successfully", user });
        }
      );
    }
  );
});

// GET /api/users/me — current logged-in user (from JWT)
router.get("/me", requireAuth, (req, res) => {
  db.get("SELECT * FROM users WHERE id = ?", [req.user.id], (err, user) => {
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user: publicUser(user) });
  });
});

// GET /api/users/friends?search= — list of users you can invite (excludes yourself)
router.get("/friends", requireAuth, (req, res) => {
  const { search } = req.query;
  let sql = "SELECT id, full_name, profile_pic_url, followers_count FROM users WHERE id != ?";
  const params = [req.user.id];
  if (search) {
    sql += " AND full_name LIKE ?";
    params.push(`%${search}%`);
  }
  sql += " ORDER BY full_name ASC";

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ friends: rows });
  });
});

// ---- Bookmarks ----

// GET /api/users/:id/bookmarks
router.get("/:id/bookmarks", requireAuth, (req, res) => {
  const sql = `
    SELECT e.* FROM events e
    JOIN bookmarks b ON e.id = b.event_id
    WHERE b.user_id = ?
    ORDER BY b.created_at DESC
  `;
  db.all(sql, [req.params.id], (err, events) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ bookmarks: events });
  });
});

// POST /api/users/:id/bookmarks  { event_id }
router.post("/:id/bookmarks", requireAuth, (req, res) => {
  const { event_id } = req.body;
  if (!event_id) return res.status(400).json({ error: "event_id is required" });
  const id = "bm-" + Date.now();
  db.run(
    "INSERT OR IGNORE INTO bookmarks (id, user_id, event_id) VALUES (?, ?, ?)",
    [id, req.params.id, event_id],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Event bookmarked successfully" });
    }
  );
});

// DELETE /api/users/:id/bookmarks/:eventId
router.delete("/:id/bookmarks/:eventId", requireAuth, (req, res) => {
  db.run(
    "DELETE FROM bookmarks WHERE user_id = ? AND event_id = ?",
    [req.params.id, req.params.eventId],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Bookmark removed" });
    }
  );
});

// ---- Follow organizers ----

// POST /api/users/:id/follow  { organizer_id }
router.post("/:id/follow", requireAuth, (req, res) => {
  const { organizer_id } = req.body;
  if (!organizer_id) return res.status(400).json({ error: "organizer_id is required" });
  // Chặn tự follow chính organizer của mình (trước đây thiếu chặn ở API, chỉ chặn ở
  // frontend, nên vẫn có thể lọt qua và tạo dữ liệu follow chính mình vô lý).
  db.get("SELECT user_id FROM organizers WHERE id = ?", [organizer_id], (e0, org) => {
    if (e0) return res.status(500).json({ error: e0.message });
    if (org && org.user_id === req.params.id) {
      return res.status(400).json({ error: "Không thể tự theo dõi chính mình" });
    }
    proceedFollow();
  });

  function proceedFollow() {
  const id = "fol-" + Date.now();
  db.run(
    "INSERT OR IGNORE INTO follows (id, user_id, organizer_id) VALUES (?, ?, ?)",
    [id, req.params.id, organizer_id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) {
        // đã follow từ trước, vẫn trả lại số hiện tại
        return db.get("SELECT followers_count FROM organizers WHERE id = ?", [organizer_id], (e2, row) => {
          res.json({ message: "Already following", followers_count: row?.followers_count });
        });
      }
      db.run("UPDATE organizers SET followers_count = followers_count + 1 WHERE id = ?", [organizer_id], () => {
        db.get("SELECT followers_count, user_id FROM organizers WHERE id = ?", [organizer_id], (e2, row) => {
          if (row?.user_id) {
            emitToUser(row.user_id, "notification:new", {
              content: "Có người vừa theo dõi bạn",
              type: "follow",
            });
          }
          res.json({ message: "Followed successfully", followers_count: row?.followers_count });
        });
      });
    }
  );
  }
});

// DELETE /api/users/:id/follow/:organizerId
router.delete("/:id/follow/:organizerId", requireAuth, (req, res) => {
  db.run(
    "DELETE FROM follows WHERE user_id = ? AND organizer_id = ?",
    [req.params.id, req.params.organizerId],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) {
        return db.get("SELECT followers_count FROM organizers WHERE id = ?", [req.params.organizerId], (e2, row) => {
          res.json({ message: "Not following", followers_count: row?.followers_count });
        });
      }
      db.run("UPDATE organizers SET followers_count = MAX(followers_count - 1, 0) WHERE id = ?", [req.params.organizerId], () => {
        db.get("SELECT followers_count FROM organizers WHERE id = ?", [req.params.organizerId], (e2, row) => {
          res.json({ message: "Unfollowed successfully", followers_count: row?.followers_count });
        });
      });
    }
  );
});

module.exports = router;
