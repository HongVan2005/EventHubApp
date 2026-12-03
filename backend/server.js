require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const { initSocket } = require("./socket");

const authRoutes = require("./routes/auth");
const eventRoutes = require("./routes/events");
const organizerRoutes = require("./routes/organizers");
const notificationRoutes = require("./routes/notifications");
const userRoutes = require("./routes/users");
const ticketRoutes = require("./routes/tickets");
const uploadRoutes = require("./routes/upload");
const messageRoutes = require("./routes/messages");
const contactRoutes = require("./routes/contact");
const adminRoutes = require("./routes/admin");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Admin Portal static files
app.use("/admin", express.static(path.join(__dirname, "../admin")));
// Serve uploaded images (avatar, event covers do người dùng tự tải lên)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/organizers", organizerRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/admin", adminRoutes);

// Root Health Check Route
app.get("/", (req, res) => {
  res.json({
    status: "online",
    name: "EventHub REST API Server",
    version: "1.1.0",
    adminPortal: `http://localhost:${PORT}/admin/admin_portal.html`,
    endpoints: {
      auth: "/api/auth/signin, /api/auth/signup, /api/auth/verify-otp, /api/auth/reset-password",
      events: "/api/events, /api/events/:id, /api/events/:id/tickets, /api/events/:id/invite",
      organizers: "/api/organizers/:id, /api/organizers/:id/reviews",
      notifications: "/api/notifications, /api/notifications/:id/respond, /api/notifications/dispatch",
      users: "/api/users/profile/:id, /api/users/me, /api/users/friends, /api/users/:id/bookmarks, /api/users/:id/follow",
      tickets: "/api/tickets/user/:userId, /api/tickets/:ticketId, /api/tickets/book",
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Generic error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const httpServer = http.createServer(app);
initSocket(httpServer);

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`==================================================`);
  console.log(`EventHub API Server running at http://localhost:${PORT}`);
  console.log(`Realtime (Socket.IO) sẵn sàng trên cùng cổng ${PORT}`);
  console.log(`Admin Portal accessible at http://localhost:${PORT}/admin/admin_portal.html`);
  console.log(`On your phone (same Wi-Fi), API base URL is http://<YOUR_PC_LAN_IP>:${PORT}/api`);
  console.log(`==================================================`);
});
