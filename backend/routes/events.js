const express = require("express");
const router = express.Router();
const db = require("../db");
const { optionalAuth, requireAuth } = require("../middleware/auth");
const { emitToUser } = require("../socket");

// GET /api/events - list, filterable by category, search, min_price, max_price, date=today|tomorrow|week
router.get("/", optionalAuth, (req, res) => {
  const { category, search, min_price, max_price, date } = req.query;
  let sql = `
    SELECT e.*, o.organizer_name, u.profile_pic_url as organizer_avatar
    FROM events e
    LEFT JOIN organizers o ON e.host_id = o.id
    LEFT JOIN users u ON u.id = o.user_id
    WHERE 1=1
  `;
  const params = [];

  if (category && category !== "all") {
    sql += " AND e.category = ?";
    params.push(category.toLowerCase());
  }
  if (search) {
    sql += " AND (e.title LIKE ? OR e.description LIKE ? OR e.location_name LIKE ?)";
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (min_price) {
    sql += " AND e.price >= ?";
    params.push(Number(min_price));
  }
  if (max_price) {
    sql += " AND e.price <= ?";
    params.push(Number(max_price));
  }
  if (date === "today") {
    sql += " AND date(e.start_time) = date('now')";
  } else if (date === "tomorrow") {
    sql += " AND date(e.start_time) = date('now', '+1 day')";
  } else if (date === "week") {
    sql += " AND date(e.start_time) BETWEEN date('now') AND date('now', '+7 day')";
  }

  sql += " ORDER BY e.start_time ASC";

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });

    if (!req.user) return res.json({ events: rows });

    db.all("SELECT event_id FROM bookmarks WHERE user_id = ?", [req.user.id], (e2, bms) => {
      const bookmarked = new Set((bms || []).map((b) => b.event_id));
      res.json({ events: rows.map((r) => ({ ...r, is_bookmarked: bookmarked.has(r.id) })) });
    });
  });
});

// GET /api/events/:id
router.get("/:id", optionalAuth, (req, res) => {
  // Trước đây không lấy ảnh thật của organizer, nên EventDetails phải tự gán cứng
  // 1 link ảnh stock cố định cho MỌI sự kiện, không đúng người tổ chức thật. Giờ JOIN
  // thêm sang users để lấy đúng profile_pic_url thật của organizer sự kiện này.
  const sql = `
    SELECT e.*, o.organizer_name, o.bio as organizer_bio, o.id as organizer_id, u.profile_pic_url as organizer_avatar
    FROM events e
    LEFT JOIN organizers o ON e.host_id = o.id
    LEFT JOIN users u ON u.id = o.user_id
    WHERE e.id = ?
  `;
  db.get(sql, [req.params.id], (err, event) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!event) return res.status(404).json({ error: "Event not found" });

    db.get("SELECT COUNT(*) as going FROM user_events WHERE event_id = ?", [event.id], (e2, row) => {
      event.going = row ? row.going : 0;
      if (!req.user) return res.json({ event });
      db.get("SELECT id FROM bookmarks WHERE user_id = ? AND event_id = ?", [req.user.id, event.id], (e3, bm) => {
        event.is_bookmarked = !!bm;
        res.json({ event });
      });
    });
  });
});

// POST /api/events - create new event (organizer/admin)
router.post("/", requireAuth, (req, res) => {
  const { host_id, title, description, category, price, start_time, end_time, location_name, latitude, longitude, cover_image_url } = req.body;
  if (!title || !category || !start_time || !end_time || !location_name) {
    return res.status(400).json({ error: "title, category, start_time, end_time, location_name are required" });
  }
  if (price !== undefined && (isNaN(price) || Number(price) < 0)) {
    return res.status(400).json({ error: "Giá vé phải là số và không được âm" });
  }
  if (new Date(start_time) >= new Date(end_time)) {
    return res.status(400).json({ error: "Thời gian bắt đầu phải trước thời gian kết thúc" });
  }

  const createEvent = (finalHostId) => {
    const id = "evt-" + Date.now();
    const sql = `INSERT INTO events (id, host_id, title, description, category, price, start_time, end_time, location_name, latitude, longitude, cover_image_url)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    db.run(sql, [id, finalHostId || null, title, description || "", category.toLowerCase(), price || 0, start_time, end_time, location_name, latitude || null, longitude || null, cover_image_url || null], function (err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ message: "Event created successfully", eventId: id });
    });
  };

  if (req.user.is_admin) {
    // Admin được phép gán event cho bất kỳ organizer nào (kể cả bỏ trống)
    return createEvent(host_id);
  }

  // User thường: bắt buộc phải dùng ĐÚNG organizer của chính mình, không được giả mạo host_id người khác
  db.get("SELECT id FROM organizers WHERE user_id = ?", [req.user.id], (err, org) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!org) return res.status(403).json({ error: "Bạn chưa là nhà tổ chức. Vui lòng đăng ký trở thành nhà tổ chức trước." });
    if (host_id && host_id !== org.id) {
      return res.status(403).json({ error: "Không thể tạo sự kiện dưới tên nhà tổ chức khác." });
    }
    createEvent(org.id);
  });
});

// PUT /api/events/:id - update event
// Kiểm tra người gọi có phải chủ sự kiện (organizer) hoặc admin không
function canManageEvent(userId, isAdmin, eventId, cb) {
  if (isAdmin) return cb(null, true);
  const sql = `
    SELECT o.user_id FROM events e
    JOIN organizers o ON e.host_id = o.id
    WHERE e.id = ?
  `;
  db.get(sql, [eventId], (err, row) => {
    if (err) return cb(err);
    cb(null, !!row && row.user_id === userId);
  });
}

router.put("/:id", requireAuth, (req, res) => {
  canManageEvent(req.user.id, req.user.is_admin, req.params.id, (err, allowed) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!allowed) return res.status(403).json({ error: "Bạn không phải chủ sự kiện này nên không thể sửa" });

    if (req.body.price !== undefined && (isNaN(req.body.price) || Number(req.body.price) < 0)) {
      return res.status(400).json({ error: "Giá vé phải là số và không được âm" });
    }
    if (req.body.start_time && req.body.end_time && new Date(req.body.start_time) >= new Date(req.body.end_time)) {
      return res.status(400).json({ error: "Thời gian bắt đầu phải trước thời gian kết thúc" });
    }

    const fields = ["title", "description", "category", "price", "start_time", "end_time", "location_name", "latitude", "longitude", "cover_image_url"];
    const updates = [];
    const params = [];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = ?`);
        params.push(req.body[f]);
      }
    });
    if (updates.length === 0) return res.status(400).json({ error: "No fields to update" });
    params.push(req.params.id);
    db.run(`UPDATE events SET ${updates.join(", ")} WHERE id = ?`, params, function (e2) {
      if (e2) return res.status(400).json({ error: e2.message });
      if (this.changes === 0) return res.status(404).json({ error: "Event not found" });
      res.json({ message: "Event updated successfully" });
    });
  });
});

// DELETE /api/events/:id
router.delete("/:id", requireAuth, (req, res) => {
  canManageEvent(req.user.id, req.user.is_admin, req.params.id, (err, allowed) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!allowed) return res.status(403).json({ error: "Bạn không phải chủ sự kiện này nên không thể xoá" });

    db.run("DELETE FROM events WHERE id = ?", [req.params.id], function (e2) {
      if (e2) {
        if (e2.message.includes("FOREIGN KEY constraint failed")) {
          return res.status(409).json({
            error: "Không thể xoá sự kiện này vì đã có người mua vé hoặc lưu (bookmark). Hãy huỷ vé/bookmark liên quan trước.",
          });
        }
        return res.status(400).json({ error: e2.message });
      }
      if (this.changes === 0) return res.status(404).json({ error: "Event not found" });
      res.json({ message: "Event deleted successfully" });
    });
  });
});

// POST /api/events/:id/tickets - buy ticket(s)
router.post("/:id/tickets", requireAuth, (req, res) => {
  const eventId = req.params.id;
  const rawQty = req.body.quantity !== undefined ? req.body.quantity : 1;
  const quantity = Number(rawQty);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    return res.status(400).json({ error: "Số lượng vé phải là số nguyên từ 1 đến 20" });
  }
  const ticketId = "tkt-" + Date.now();
  const ticketCode = "EVT-" + Math.floor(100000 + Math.random() * 900000);

  db.get("SELECT id FROM events WHERE id = ?", [eventId], (err, event) => {
    if (!event) return res.status(404).json({ error: "Event not found" });

    db.run(
      "INSERT INTO user_events (id, user_id, event_id, quantity, ticket_code) VALUES (?, ?, ?, ?, ?)",
      [ticketId, req.user.id, eventId, quantity, ticketCode],
      function (err) {
        if (err) return res.status(400).json({ error: err.message });
        res.json({ message: "Ticket purchased successfully", ticketId, ticketCode, quantity });
      }
    );
  });
});

// POST /api/events/:id/invite - invite friends to an event (creates notifications)
router.post("/:id/invite", requireAuth, (req, res) => {
  const eventId = req.params.id;
  const { recipient_ids, platform } = req.body;
  if (!Array.isArray(recipient_ids) || recipient_ids.length === 0) {
    return res.status(400).json({ error: "recipient_ids (array) is required" });
  }

  db.get("SELECT title, cover_image_url FROM events WHERE id = ?", [eventId], (err, event) => {
    if (!event) return res.status(404).json({ error: "Event not found" });

    db.get("SELECT full_name, profile_pic_url FROM users WHERE id = ?", [req.user.id], (e2, sender) => {
      const shareStmt = db.prepare("INSERT INTO shares_invites (id, sender_id, recipient_id, event_id, platform) VALUES (?, ?, ?, ?, ?)");
      const notifStmt = db.prepare(
        "INSERT INTO notifications (id, user_id, actor_name, actor_avatar, type, title, content, event_id, status) VALUES (?, ?, ?, ?, 'invite', ?, ?, ?, 'PENDING')"
      );

      recipient_ids.forEach((rid) => {
        const shareId = "share-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
        shareStmt.run([shareId, req.user.id, rid, eventId, platform || "app"]);

        const notifId = "notif-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
        notifStmt.run([notifId, rid, sender ? sender.full_name : "Someone", sender ? sender.profile_pic_url : null, sender ? sender.full_name : "Someone", `Invite ${event.title}`, eventId]);

        emitToUser(rid, "notification:new", {
          id: notifId,
          actor_name: sender ? sender.full_name : "Someone",
          content: `Invite ${event.title}`,
          type: "invite",
        });
      });

      shareStmt.finalize();
      notifStmt.finalize(() => {
        res.json({ message: `Invited ${recipient_ids.length} friend(s) successfully` });
      });
    });
  });
});

module.exports = router;
