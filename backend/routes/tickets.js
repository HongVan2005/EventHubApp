const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireAuth } = require("../middleware/auth");

// GET /api/tickets/user/:userId — "My Tickets" list for a user
router.get("/user/:userId", requireAuth, (req, res) => {
  if (req.user.id !== req.params.userId) return res.status(403).json({ error: "Not allowed" });

  const query = `
    SELECT ue.id as ticket_id, ue.status, ue.quantity, ue.ticket_code, ue.purchase_date,
           e.id as event_id, e.title, e.start_time, e.end_time, e.location_name, e.price, e.cover_image_url,
           o.organizer_name
    FROM user_events ue
    JOIN events e ON ue.event_id = e.id
    LEFT JOIN organizers o ON e.host_id = o.id
    WHERE ue.user_id = ?
    ORDER BY ue.purchase_date DESC
  `;
  db.all(query, [req.params.userId], (err, tickets) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ tickets });
  });
});

// GET /api/tickets/:ticketId — single ticket detail (for QR / ticket screen)
router.get("/:ticketId", requireAuth, (req, res) => {
  const query = `
    SELECT ue.id as ticket_id, ue.status, ue.quantity, ue.ticket_code, ue.purchase_date, ue.user_id,
           e.*, o.organizer_name
    FROM user_events ue
    JOIN events e ON ue.event_id = e.id
    LEFT JOIN organizers o ON e.host_id = o.id
    WHERE ue.id = ?
  `;
  db.get(query, [req.params.ticketId], (err, ticket) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!ticket) return res.status(404).json({ error: "Ticket not found" });
    if (ticket.user_id !== req.user.id) return res.status(403).json({ error: "Not allowed" });
    res.json({ ticket, qrCodeData: `EVENTHUB-TICKET-${ticket.ticket_id}` });
  });
});

// POST /api/tickets/book — alternate booking endpoint (same effect as /events/:id/tickets)
router.post("/book", requireAuth, (req, res) => {
  const { event_id } = req.body;
  const quantity = Number(req.body.quantity !== undefined ? req.body.quantity : 1);
  if (!event_id) return res.status(400).json({ error: "event_id is required" });
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    return res.status(400).json({ error: "Số lượng vé phải là số nguyên từ 1 đến 20" });
  }

  db.get("SELECT id FROM events WHERE id = ?", [event_id], (err, event) => {
    if (!event) return res.status(404).json({ error: "Event not found" });

    const ticketId = "tkt-" + Date.now();
    const ticketCode = "EVT-" + Math.floor(100000 + Math.random() * 900000);
    db.run(
      "INSERT INTO user_events (id, user_id, event_id, quantity, ticket_code) VALUES (?, ?, ?, ?, ?)",
      [ticketId, req.user.id, event_id, quantity, ticketCode],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Ticket booked successfully!", ticketId, ticketCode, quantity });
      }
    );
  });
});

// GET /api/tickets/lookup/:ticketCode — organizer quét QR, tra cứu thông tin vé trước khi check-in
router.get("/lookup/:ticketCode", requireAuth, (req, res) => {
  const query = `
    SELECT ue.id as ticket_id, ue.status, ue.quantity, ue.ticket_code, ue.checked_in_at,
           e.id as event_id, e.title, e.host_id,
           u.full_name as attendee_name, u.profile_pic_url as attendee_avatar
    FROM user_events ue
    JOIN events e ON ue.event_id = e.id
    JOIN users u ON ue.user_id = u.id
    WHERE ue.ticket_code = ?
  `;
  db.get(query, [req.params.ticketCode], (err, ticket) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!ticket) return res.status(404).json({ error: "Mã vé không tồn tại trong hệ thống" });

    // Chỉ organizer sở hữu sự kiện đó (hoặc admin) mới được xem/check-in
    db.get("SELECT user_id FROM organizers WHERE id = ?", [ticket.host_id], (e2, org) => {
      const isOwner = org && org.user_id === req.user.id;
      if (!isOwner && !req.user.is_admin) {
        return res.status(403).json({ error: "Bạn không phải nhà tổ chức của sự kiện này" });
      }
      res.json({ ticket });
    });
  });
});

// PUT /api/tickets/checkin/:ticketCode — check-in vé tại cổng sự kiện
router.put("/checkin/:ticketCode", requireAuth, (req, res) => {
  const query = `
    SELECT ue.id as ticket_id, ue.status, ue.checked_in_at, e.host_id
    FROM user_events ue JOIN events e ON ue.event_id = e.id
    WHERE ue.ticket_code = ?
  `;
  db.get(query, [req.params.ticketCode], (err, ticket) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!ticket) return res.status(404).json({ error: "Mã vé không tồn tại" });

    db.get("SELECT user_id FROM organizers WHERE id = ?", [ticket.host_id], (e2, org) => {
      const isOwner = org && org.user_id === req.user.id;
      if (!isOwner && !req.user.is_admin) {
        return res.status(403).json({ error: "Bạn không phải nhà tổ chức của sự kiện này" });
      }
      if (ticket.status !== "ACTIVE") {
        return res.status(400).json({ error: `Vé không hợp lệ (trạng thái: ${ticket.status})` });
      }
      if (ticket.checked_in_at) {
        return res.status(400).json({ error: `Vé này đã được check-in lúc ${ticket.checked_in_at}` });
      }

      db.run(
        "UPDATE user_events SET checked_in_at = CURRENT_TIMESTAMP WHERE id = ?",
        [ticket.ticket_id],
        (e3) => {
          if (e3) return res.status(500).json({ error: e3.message });
          res.json({ message: "Check-in thành công! Chào mừng bạn tới sự kiện." });
        }
      );
    });
  });
});

module.exports = router;
