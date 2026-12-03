const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const db = require("../db");
const { requireAuth } = require("../middleware/auth");
const { emitToUser } = require("../socket");

const uploadDir = path.join(__dirname, "../uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });

const get = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });

const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });

function conversationId(a, b) {
  return [String(a), String(b)].sort().join("__");
}

// Migration bổ sung cột, không xóa hoặc thay đổi tin nhắn cũ.
const schemaReady = (async () => {
  const columns = await all("PRAGMA table_info(messages)");
  const existing = new Set(columns.map((column) => column.name));
  const additions = [
    ["message_type", "TEXT DEFAULT 'text'"],
    ["image_url", "TEXT"],
    ["reply_to_id", "TEXT"],
    ["is_revoked", "INTEGER DEFAULT 0"],
    ["deleted_for_sender", "INTEGER DEFAULT 0"],
    ["deleted_for_recipient", "INTEGER DEFAULT 0"],
    ["delivered_at", "DATETIME"],
  ];

  for (const [name, definition] of additions) {
    if (!existing.has(name)) {
      await run(`ALTER TABLE messages ADD COLUMN ${name} ${definition}`);
      console.log(`Messages migration: added ${name}`);
    }
  }
})();

router.use(requireAuth);
router.use(async (req, res, next) => {
  try {
    await schemaReady;
    next();
  } catch (err) {
    console.error("Message schema error:", err);
    res.status(500).json({ error: "Không thể khởi tạo dữ liệu tin nhắn" });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const extensions = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
      "image/gif": ".gif",
      "image/heic": ".heic",
      "image/heif": ".heif",
    };
    const ext = extensions[file.mimetype];
    if (!ext) return cb(new Error("Định dạng ảnh không được hỗ trợ"));
    cb(null, `message-${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

const imageUpload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "image/jpeg", "image/png", "image/webp",
      "image/gif", "image/heic", "image/heif",
    ];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Chỉ chấp nhận file ảnh JPG, PNG, WEBP, GIF hoặc HEIC"));
    }
    cb(null, true);
  },
});

function getImageUrl(req, filename) {
  const forwardedProto = req.get("x-forwarded-proto");
  const protocol = forwardedProto || req.protocol;
  return `${protocol}://${req.get("host")}/uploads/${filename}`;
}

async function getConversationMessages(myId, otherId) {
  return all(
    `SELECT
       m.*,
       reply.content AS reply_content,
       reply.sender_id AS reply_sender_id,
       reply.message_type AS reply_message_type,
       reply.is_revoked AS reply_is_revoked
     FROM messages m
     LEFT JOIN messages reply ON reply.id = m.reply_to_id
     WHERE m.conversation_id = ?
       AND (
         (m.sender_id = ? AND COALESCE(m.deleted_for_sender, 0) = 0)
         OR
         (m.recipient_id = ? AND COALESCE(m.deleted_for_recipient, 0) = 0)
       )
     ORDER BY m.created_at ASC, m.rowid ASC`,
    [conversationId(myId, otherId), String(myId), String(myId)]
  );
}

async function createMessage(req, recipientId, content, type, imageUrl = null, replyToId = null) {
  const senderId = String(req.user.id);
  recipientId = String(recipientId);

  if (!recipientId || senderId === recipientId) {
    const error = new Error("Người nhận không hợp lệ");
    error.status = 400;
    throw error;
  }

  if (replyToId) {
    const original = await get(
      "SELECT id FROM messages WHERE id = ? AND conversation_id = ?",
      [String(replyToId), conversationId(senderId, recipientId)]
    );
    if (!original) {
      const error = new Error("Tin nhắn được trả lời không tồn tại");
      error.status = 404;
      throw error;
    }
  }

  const id = crypto.randomUUID();
  await run(
    `INSERT INTO messages
      (id, conversation_id, sender_id, sender_type, recipient_id,
       content, is_read, message_type, image_url, reply_to_id)
     VALUES (?, ?, ?, 'user', ?, ?, 0, ?, ?, ?)`,
    [
      id,
      conversationId(senderId, recipientId),
      senderId,
      recipientId,
      content || "",
      type,
      imageUrl,
      replyToId || null,
    ]
  );

  const message = await get(
    `SELECT m.*,
       reply.content AS reply_content,
       reply.sender_id AS reply_sender_id,
       reply.message_type AS reply_message_type,
       reply.is_revoked AS reply_is_revoked
     FROM messages m
     LEFT JOIN messages reply ON reply.id = m.reply_to_id
     WHERE m.id = ?`,
    [id]
  );

  emitToUser(recipientId, "message:new", message);
  emitToUser(senderId, "message:new", message);

  return message;
}

// Số tin nhắn chưa đọc
router.get("/unread-count", async (req, res) => {
  try {
    const row = await get(
      "SELECT COUNT(*) AS count FROM messages WHERE recipient_id = ? AND is_read = 0 AND COALESCE(deleted_for_recipient, 0) = 0",
      [String(req.user.id)]
    );
    res.json({ count: row?.count || 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không lấy được số tin nhắn chưa đọc" });
  }
});

// Tìm trong tên người dùng và nội dung tin nhắn
router.get("/search", async (req, res) => {
  try {
    const myId = String(req.user.id);
    const q = String(req.query.q || "").trim();
    if (!q) return res.json({ results: [] });

    const rows = await all(
      `SELECT m.*,
        u.id AS other_user_id,
        u.full_name AS other_name,
        u.profile_pic_url AS other_avatar
       FROM messages m
       JOIN users u ON u.id = CASE
         WHEN m.sender_id = ? THEN m.recipient_id
         ELSE m.sender_id
       END
       WHERE (m.sender_id = ? OR m.recipient_id = ?)
         AND m.content LIKE ?
         AND COALESCE(m.is_revoked, 0) = 0
         AND (
           (m.sender_id = ? AND COALESCE(m.deleted_for_sender, 0) = 0)
           OR
           (m.recipient_id = ? AND COALESCE(m.deleted_for_recipient, 0) = 0)
         )
       ORDER BY m.created_at DESC
       LIMIT 100`,
      [myId, myId, myId, `%${q}%`, myId, myId]
    );

    res.json({ results: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không tìm kiếm được tin nhắn" });
  }
});

// Danh sách hội thoại
router.get("/", async (req, res) => {
  try {
    const myId = String(req.user.id);
    const rows = await all(
      `SELECT
         m.*,
         u.id AS other_user_id,
         u.full_name AS other_name,
         u.profile_pic_url AS other_avatar,
         (
           SELECT COUNT(*) FROM messages unread
           WHERE unread.conversation_id = m.conversation_id
             AND unread.recipient_id = ?
             AND unread.is_read = 0
             AND COALESCE(unread.deleted_for_recipient, 0) = 0
         ) AS unread_count
       FROM messages m
       JOIN users u ON u.id = CASE
         WHEN m.sender_id = ? THEN m.recipient_id
         ELSE m.sender_id
       END
       WHERE (m.sender_id = ? OR m.recipient_id = ?)
         AND m.id = (
           SELECT latest.id
           FROM messages latest
           WHERE latest.conversation_id = m.conversation_id
             AND (
               (latest.sender_id = ? AND COALESCE(latest.deleted_for_sender, 0) = 0)
               OR
               (latest.recipient_id = ? AND COALESCE(latest.deleted_for_recipient, 0) = 0)
             )
           ORDER BY latest.created_at DESC, latest.rowid DESC
           LIMIT 1
         )
       ORDER BY m.created_at DESC`,
      [myId, myId, myId, myId, myId, myId]
    );

    res.json({ conversations: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không tải được danh sách hội thoại" });
  }
});

// Đánh dấu đã đọc
router.post("/:otherUserId/read", async (req, res) => {
  try {
    const myId = String(req.user.id);
    const otherId = String(req.params.otherUserId);

    await run(
      `UPDATE messages
       SET is_read = 1
       WHERE conversation_id = ?
         AND recipient_id = ?
         AND sender_id = ?
         AND is_read = 0`,
      [conversationId(myId, otherId), myId, otherId]
    );

    emitToUser(otherId, "message:read", {
      conversationId: conversationId(myId, otherId),
      readerId: myId,
    });

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không đánh dấu đã đọc được" });
  }
});

// Gửi ảnh trong hội thoại
router.post("/:otherUserId/image", imageUpload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Bạn chưa chọn ảnh" });

    const imageUrl = getImageUrl(req, req.file.filename);
    const message = await createMessage(
      req,
      req.params.otherUserId,
      "",
      "image",
      imageUrl,
      req.body.replyToId || null
    );

    const messages = await getConversationMessages(req.user.id, req.params.otherUserId);
    res.status(201).json({ message, messages });
  } catch (err) {
    console.error(err);
    if (req.file) fs.unlink(req.file.path, () => {});
    res.status(err.status || 500).json({ error: err.message || "Gửi ảnh thất bại" });
  }
});

// Gửi tin nhắn văn bản
router.post("/:otherUserId", async (req, res) => {
  try {
    const content = String(req.body.content || "").trim();
    if (!content) return res.status(400).json({ error: "Nội dung tin nhắn không được để trống" });
    if (content.length > 10000) return res.status(400).json({ error: "Tin nhắn quá dài" });

    await createMessage(
      req,
      req.params.otherUserId,
      content,
      "text",
      null,
      req.body.replyToId || null
    );

    const messages = await getConversationMessages(req.user.id, req.params.otherUserId);
    res.status(201).json({ messages });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || "Gửi tin nhắn thất bại" });
  }
});

// Thu hồi tin nhắn do mình gửi
router.patch("/:messageId/revoke", async (req, res) => {
  try {
    const myId = String(req.user.id);
    const message = await get("SELECT * FROM messages WHERE id = ?", [req.params.messageId]);

    if (!message) return res.status(404).json({ error: "Không tìm thấy tin nhắn" });
    if (String(message.sender_id) !== myId) {
      return res.status(403).json({ error: "Bạn chỉ có thể thu hồi tin nhắn do mình gửi" });
    }

    await run(
      "UPDATE messages SET is_revoked = 1, content = '', image_url = NULL WHERE id = ?",
      [message.id]
    );

    const updated = { ...message, is_revoked: 1, content: "", image_url: null };
    emitToUser(message.recipient_id, "message:updated", updated);
    emitToUser(myId, "message:updated", updated);

    res.json({ success: true, message: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Thu hồi tin nhắn thất bại" });
  }
});

// Xóa tin nhắn chỉ ở phía tài khoản hiện tại
router.delete("/:messageId", async (req, res) => {
  try {
    const myId = String(req.user.id);
    const message = await get("SELECT * FROM messages WHERE id = ?", [req.params.messageId]);

    if (!message) return res.status(404).json({ error: "Không tìm thấy tin nhắn" });

    let column;
    if (String(message.sender_id) === myId) column = "deleted_for_sender";
    else if (String(message.recipient_id) === myId) column = "deleted_for_recipient";
    else return res.status(403).json({ error: "Bạn không có quyền xóa tin nhắn này" });

    await run(`UPDATE messages SET ${column} = 1 WHERE id = ?`, [message.id]);

    res.json({ success: true, messageId: message.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Xóa tin nhắn thất bại" });
  }
});

// Lấy lịch sử hội thoại
router.get("/:otherUserId", async (req, res) => {
  try {
    const rows = await getConversationMessages(req.user.id, req.params.otherUserId);
    res.json({ messages: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không tải được cuộc trò chuyện" });
  }
});

module.exports = router;
