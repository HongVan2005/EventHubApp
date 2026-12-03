const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("./middleware/auth");

let io = null;
const userSockets = new Map(); // userId -> Set(socketId)

function initSocket(httpServer) {
  io = new Server(httpServer, { cors: { origin: "*" } });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Missing token"));
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      socket.userId = payload.id;
      next();
    } catch (e) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const uid = socket.userId;
    if (!userSockets.has(uid)) userSockets.set(uid, new Set());
    userSockets.get(uid).add(socket.id);
    console.log(`🔌 Socket connected: user ${uid} (${socket.id})`);

    socket.on("disconnect", () => {
      userSockets.get(uid)?.delete(socket.id);
      if (userSockets.get(uid)?.size === 0) userSockets.delete(uid);
    });
  });

  return io;
}

// Gửi 1 sự kiện realtime tới TẤT CẢ thiết bị đang mở app của 1 user cụ thể
function emitToUser(userId, event, payload) {
  if (!io) return;
  const sockets = userSockets.get(userId);
  if (!sockets) return;
  sockets.forEach((sid) => io.to(sid).emit(event, payload));
}

module.exports = { initSocket, emitToUser };
