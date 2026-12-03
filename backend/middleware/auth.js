const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const JWT_SECRET = process.env.JWT_SECRET || "eventhub_dev_secret_change_me";
const ACCESS_TOKEN_TTL = "15m"; // access token sống ngắn, refresh token lo việc duy trì phiên dài hạn
const REFRESH_TOKEN_TTL_DAYS = 30;

// Requires a valid token — rejects the request if missing/invalid
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing authentication token" });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload; // { id, email, is_admin }
    next();
  } catch (e) {
    // Phân biệt rõ hết hạn (client nên tự refresh) với token hỏng/không hợp lệ
    if (e.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Access token expired", code: "TOKEN_EXPIRED" });
    }
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

// Attaches req.user if a valid token is present, but doesn't reject otherwise
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (e) {
      req.user = null;
    }
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || !req.user.is_admin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

function signAccessToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, is_admin: !!user.is_admin },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );
}

// Chuỗi ngẫu nhiên an toàn, không phải JWT — chỉ dùng để tra trong DB (refresh_tokens)
function generateRefreshToken() {
  return crypto.randomBytes(40).toString("hex");
}

function refreshTokenExpiryDate() {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

// Giữ signToken (alias của signAccessToken) để không phá vỡ code cũ nếu còn sót đâu đó
const signToken = signAccessToken;

module.exports = {
  requireAuth,
  optionalAuth,
  requireAdmin,
  signToken,
  signAccessToken,
  generateRefreshToken,
  refreshTokenExpiryDate,
  JWT_SECRET,
};
