const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { emitToUser } = require("../socket");

// GET /api/notifications — for the logged-in user
router.get("/", requireAuth, (req, res) => {
  db.all(
    "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC",
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ notifications: rows });
    }
  );
});

// PUT /api/notifications/:id/read — mark as read
router.put("/:id/read", requireAuth, (req, res) => {
  db.run(
    "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
    [req.params.id, req.user.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Marked as read" });
    }
  );
});

// PUT /api/notifications/:id/respond  { action: 'accept' | 'reject' } — invite response
router.put("/:id/respond", requireAuth, (req, res) => {
  const { action } = req.body;
  if (!["accept", "reject"].includes(action)) {
    return res.status(400).json({ error: "action must be 'accept' or 'reject'" });
  }
  const status = action === "accept" ? "ACCEPTED" : "REJECTED";

  db.get("SELECT * FROM notifications WHERE id = ? AND user_id = ?", [req.params.id, req.user.id], (err, notif) => {
    if (!notif) return res.status(404).json({ error: "Notification not found" });

    db.run("UPDATE notifications SET status = ? WHERE id = ?", [status, req.params.id], (e2) => {
      if (e2) return res.status(500).json({ error: e2.message });

      if (action === "accept" && notif.event_id) {
        const ticketId = "tkt-" + Date.now();
        const ticketCode = "EVT-" + Math.floor(100000 + Math.random() * 900000);
        db.run(
          "INSERT INTO user_events (id, user_id, event_id, ticket_code) VALUES (?, ?, ?, ?)",
          [ticketId, req.user.id, notif.event_id, ticketCode],
          () => res.json({ message: `Invite ${status.toLowerCase()}`, status })
        );
      } else {
        res.json({ message: `Invite ${status.toLowerCase()}`, status });
      }
    });
  });
});

// POST /api/notifications/dispatch — admin-only push notification broadcast
router.post("/dispatch", requireAuth, requireAdmin, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ error: "title and content are required" });

  db.all("SELECT id FROM users", [], (err, users) => {
    if (err) return res.status(500).json({ error: err.message });

    const stmt = db.prepare(
      "INSERT INTO notifications (id, user_id, actor_name, type, title, content, status) VALUES (?, ?, 'EventHub', 'info', ?, ?, 'NONE')"
    );
    users.forEach((usr) => {
      const notifId = "notif-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
      stmt.run([notifId, usr.id, title, content]);
      emitToUser(usr.id, "notification:new", { content: title, type: "info" });
    });
    stmt.finalize(() => {
      res.json({ message: `Push notification dispatched to ${users.length} users` });
    });
  });
});

module.exports = router;
