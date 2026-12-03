const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const { requireAuth } = require("../middleware/auth");

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "../uploads")),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `img-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) return cb(new Error("Chỉ chấp nhận file ảnh"));
    cb(null, true);
  },
});

// POST /api/upload — multipart/form-data, field name "image"
// Trả về URL tuyệt đối để lưu thẳng vào profile_pic_url / cover_image_url
router.post("/", requireAuth, upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Không có file ảnh nào được gửi lên" });
  const protocol = req.protocol;
  const host = req.get("host");
  const url = `${protocol}://${host}/uploads/${req.file.filename}`;
  res.json({ message: "Tải ảnh lên thành công", url });
});

module.exports = router;
