const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const bcrypt = require("bcryptjs");

const dbPath = path.resolve(__dirname, "eventhub.sqlite");
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error("Error opening database:", err);
  else console.log("Connected to EventHub SQLite database.");
});

// Promisified helpers - avoids callback-ordering pitfalls of raw sqlite3
// prepared statements and makes every insert's success/failure explicit.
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

const TABLES = [
  `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      profile_pic_url TEXT,
      interests TEXT,
      about_me TEXT,
      following_count INTEGER DEFAULT 0,
      followers_count INTEGER DEFAULT 0,
      is_admin INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS organizers (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      organizer_name TEXT NOT NULL,
      bio TEXT,
      events_count INTEGER DEFAULT 0,
      followers_count INTEGER DEFAULT 0,
      total_views INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      host_id TEXT,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL,
      price REAL DEFAULT 0.00,
      start_time DATETIME NOT NULL,
      end_time DATETIME NOT NULL,
      location_name TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      cover_image_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (host_id) REFERENCES organizers(id)
  )`,
  `CREATE TABLE IF NOT EXISTS user_events (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      event_id TEXT,
      quantity INTEGER DEFAULT 1,
      purchase_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      ticket_code TEXT UNIQUE NOT NULL,
      status TEXT DEFAULT 'ACTIVE',
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (event_id) REFERENCES events(id)
  )`,
  `CREATE TABLE IF NOT EXISTS bookmarks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      event_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, event_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (event_id) REFERENCES events(id)
  )`,
  `CREATE TABLE IF NOT EXISTS follows (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      organizer_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, organizer_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (organizer_id) REFERENCES organizers(id)
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      organizer_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (organizer_id) REFERENCES organizers(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      actor_name TEXT,
      actor_avatar TEXT,
      type TEXT DEFAULT 'info',
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      status TEXT DEFAULT 'PENDING',
      event_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS shares_invites (
      id TEXT PRIMARY KEY,
      sender_id TEXT,
      recipient_id TEXT,
      event_id TEXT,
      platform TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      sender_type TEXT DEFAULT 'user',
      recipient_id TEXT NOT NULL,
      content TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      name TEXT,
      email TEXT,
      subject TEXT,
      content TEXT NOT NULL,
      status TEXT DEFAULT 'NEW',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      otp_code TEXT NOT NULL,
      verified INTEGER DEFAULT 0,
      used INTEGER DEFAULT 0,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL,
      revoked INTEGER DEFAULT 0,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
];

const USERS = [
  ["usr-1", "VanAdmin", "ashfak@email.com", "https://i.pravatar.cc/150?img=11", "Games Online, Concert, Music, Art, Movie, Others", "Enjoy your favorite dishe and a lovely your friends and family and have a great time. Food from local food trucks will be available for purchase.", 350, 346, 0],
  ["usr-2", "James Wilson", "david@email.com", "https://i.pravatar.cc/150?img=12", "Music, Food, Conference", "Enjoy your favorite dishe and a lovely your friends and family and have a great time.", 350, 346, 0],
  ["usr-3", "Ashish Sayani", "admin@eventhub.com", "https://i.pravatar.cc/150?img=33", "Management, Sports", "Quản trị viên hệ thống EventHub.", 12, 40, 1],
  ["usr-4", "William Brown", "alex@email.com", "https://i.pravatar.cc/100?img=1", "Music", "", 20, 2000, 0],
  ["usr-5", "Ethan Taylor", "micheal@email.com", "https://i.pravatar.cc/100?img=2", "Sports", "", 10, 56, 0],
  ["usr-6", "Daniel Miller", "cristofer@email.com", "https://i.pravatar.cc/100?img=3", "Art", "", 5, 300, 0],
  ["usr-7", "Lucas Anderson", "rocks@email.com", "https://i.pravatar.cc/100?img=6", "Music", "", 15, 893, 0],
  ["usr-8", "Henry Thomas", "roman@email.com", "https://i.pravatar.cc/100?img=7", "Sports", "", 8, 225, 0],
];

const ORGANIZERS = [
  ["org-1", "usr-1", "VanAdmin", "Enjoy your favorite dishe and a lovely your friends and family and have a great time. Food from local food trucks will be available for purchase.", 12, 346, 15400],
  ["org-2", "usr-2", "James Wilson", "Enjoy your favorite dishe and a lovely your friends and family and have a great time. Food from local food trucks will be available for purchase.", 24, 346, 32000],
  // Trước đây chỉ có 2 organizer (org-1, org-2) nên khi test hay bị lặp lại đúng 1-2 người,
  // dễ nhầm là app bị lỗi "chỉ toàn thấy 1 user". Thêm các organizer khác nhau, mỗi người
  // gắn với 1 user_id riêng (usr-4..usr-8) để có nhiều danh tính thật, khác nhau để nhắn tin thử.
  ["org-3", "usr-4", "William Brown", "Chuyên tổ chức các đêm nhạc sống và lễ hội âm nhạc trong thành phố.", 6, 2000, 9800],
  ["org-4", "usr-5", "Ethan Taylor", "Tổ chức các sự kiện thể thao cộng đồng, giải chạy và giao lưu bóng đá.", 4, 56, 3100],
  ["org-5", "usr-6", "Daniel Miller", "Giám tuyển các buổi triển lãm nghệ thuật đương đại và workshop sáng tạo.", 3, 300, 5200],
  ["org-6", "usr-7", "Lucas Anderson", "Ban tổ chức các show nhạc điện tử và DJ set cuối tuần.", 5, 893, 12400],
];

const EVENTS = [
  ["evt-1", "org-1", "International Band Music Concert", "Enjoy your favorite dishe and a lovely your friends and family and have a great time. Food from local food trucks will be available for purchase.", "music", 120.0, "2021-12-14 16:00:00", "2021-12-14 21:00:00", "Gala Convention Center, 36 Guild Street London, UK", 51.5074, -0.1278, "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800"],
  ["evt-2", "org-2", "Jo Malone London's Mother's Day Presents", "Special mother's day celebration featuring food trucks and art workshops.", "food", 80.0, "2021-05-01 14:00:00", "2021-05-01 17:00:00", "Radius Gallery, Santa Cruz, CA", 36.9741, -122.0308, "https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=800"],
  ["evt-3", "org-1", "A Virtual Evening of Smooth Jazz", "Relaxing jazz concert streamed globally with interactive chat.", "music", 60.0, "2021-05-01 14:00:00", "2021-05-01 17:00:00", "Lot 13, Oakland, CA", 37.8044, -122.2712, "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800"],
  ["evt-4", "org-2", "Women's Leadership Conference 2021", "Empowering female leaders across technology and business.", "art", 45.0, "2021-04-24 13:30:00", "2021-04-24 17:00:00", "53 Bush St, San Francisco, CA", 37.7908, -122.4014, "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800"],
  ["evt-5", "org-1", "International Kids Safe Parents Night Out", "Safe supervised fun for kids while parents enjoy a night out.", "sports", 20.0, "2021-04-23 18:00:00", "2021-04-23 22:00:00", "Lot 13, Oakland, CA", 37.8044, -122.2712, "https://images.unsplash.com/photo-1511578314322-379afb476865?w=800"],
  ["evt-6", "org-2", "Collectivity Plays the Music of Jimi", "Tribute performance to a music legend.", "music", 35.0, "2021-06-21 22:00:00", "2021-06-22 01:00:00", "Longboard Margarita Bar", 33.6, -117.9, "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800"],
  ["evt-7", "org-1", "International Gala Music Festival", "A grand international festival celebrating music from around the world.", "music", 99.0, "2021-04-25 10:15:00", "2021-04-25 22:00:00", "36 Guild Street London, UK", 51.5074, -0.1278, "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800"],
  // Sự kiện của các organizer mới (org-3..org-6) để mỗi organizer đều có sự kiện thật,
  // bấm vào xem chi tiết sẽ dẫn đúng tới trang của người đó (không phải trang của mình).
  ["evt-8", "org-3", "Live Acoustic Night", "Một đêm nhạc acoustic mộc mạc với các nghệ sĩ độc lập trong thành phố.", "music", 25.0, "2026-10-10 19:00:00", "2026-10-10 22:00:00", "The Attic Lounge, Da Nang", 16.0544, 108.2022, "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800"],
  ["evt-9", "org-4", "City Fun Run 5K", "Giải chạy bộ cộng đồng 5km, phù hợp mọi lứa tuổi, có huy chương finisher.", "sports", 15.0, "2026-10-18 06:00:00", "2026-10-18 09:00:00", "Riverside Park, Da Nang", 16.068, 108.2208, "https://images.unsplash.com/photo-1502904550040-7534597429ae?w=800"],
  ["evt-10", "org-5", "Contemporary Art Pop-up", "Triển lãm nghệ thuật đương đại pop-up với các tác phẩm sắp đặt tương tác.", "art", 10.0, "2026-11-02 10:00:00", "2026-11-02 20:00:00", "Riverside Gallery, Da Nang", 16.0678, 108.2199, "https://images.unsplash.com/photo-1531058020387-3be344556be6?w=800"],
  ["evt-11", "org-6", "Sunset Electronic Set", "Show nhạc điện tử ngoài trời lúc hoàng hôn với line-up DJ khách mời.", "music", 30.0, "2026-11-14 17:00:00", "2026-11-14 23:00:00", "Beach Club, Da Nang", 16.0601, 108.2478, "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800"],
];

const REVIEWS = [
  ["rv-1", "org-2", "usr-7", 4, "Cinemas is the ultimate experience to see new movies in Gold Class or Vmax. Find a cinema near you."],
  ["rv-2", "org-2", "usr-4", 4, "Cinemas is the ultimate experience to see new movies in Gold Class or Vmax. Find a cinema near you."],
  ["rv-3", "org-2", "usr-6", 5, "Cinemas is the ultimate experience to see new movies in Gold Class or Vmax."],
];

const NOTIFICATIONS = [
  ["notif-1", "usr-1", "James Wilson", "https://i.pravatar.cc/100?img=12", "invite", "James Wilson", "Invite Jo Malone London's Mother's", "evt-2", "PENDING"],
  ["notif-2", "usr-1", "Adnan Safi", "https://i.pravatar.cc/100?img=13", "follow", "Adnan Safi", "Started following you", null, "NONE"],
  ["notif-3", "usr-1", "Joan Baker", "https://i.pravatar.cc/100?img=14", "invite", "Joan Baker", "Invite A virtual Evening of Smooth Jazz", "evt-3", "PENDING"],
  ["notif-4", "usr-1", "Ronald C. Kinch", "https://i.pravatar.cc/100?img=15", "like", "Ronald C. Kinch", "Like you events", null, "NONE"],
  ["notif-5", "usr-1", "Clara Tolson", "https://i.pravatar.cc/100?img=16", "join", "Clara Tolson", "Join your Event Gala Music Festival", "evt-7", "NONE"],
];

// Thêm các organizer/event demo mới (org-3..org-6, evt-8..evt-11) vào một DB đã tồn tại
// từ trước mà không đụng tới dữ liệu thật của user (tài khoản, tin nhắn, follow...).
// Dùng INSERT OR IGNORE nên chạy lại nhiều lần vẫn an toàn, không tạo trùng.
async function ensureExtraDemoIdentities() {
  for (const orgRow of ORGANIZERS) {
    await run(
      `INSERT OR IGNORE INTO organizers (id, user_id, organizer_name, bio, events_count, followers_count, total_views) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      orgRow
    );
  }
  for (const evtRow of EVENTS) {
    await run(
      `INSERT OR IGNORE INTO events (id, host_id, title, description, category, price, start_time, end_time, location_name, latitude, longitude, cover_image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      evtRow
    );
  }
}

async function initDb() {
  db.run("PRAGMA foreign_keys = ON");

  for (const sql of TABLES) {
    await run(sql);
  }

// Migration nhẹ: nếu DB đã tồn tại từ bản cũ (thiếu cột mới), tự thêm vào
  const userCols = await new Promise((resolve, reject) => {
    db.all("PRAGMA table_info(users)", [], (err, rows) => (err ? reject(err) : resolve(rows)));
  });
  const hasAboutMe = userCols.some((c) => c.name === "about_me");
  if (!hasAboutMe) {
    console.log("Migrating: adding about_me column to users...");
    await run("ALTER TABLE users ADD COLUMN about_me TEXT");
  }

  const ticketCols = await new Promise((resolve, reject) => {
    db.all("PRAGMA table_info(user_events)", [], (err, rows) => (err ? reject(err) : resolve(rows)));
  });
  if (!ticketCols.some((c) => c.name === "checked_in_at")) {
    console.log("Migrating: adding checked_in_at column to user_events...");
    await run("ALTER TABLE user_events ADD COLUMN checked_in_at DATETIME");
  }

// Dọn dữ liệu follow chính mình có thể đã lỡ tạo ra từ trước khi có chặn ở
// route follow (organizer.user_id === follower user_id là vô lý, xóa đi).
  await run(`
    DELETE FROM follows
    WHERE id IN (
      SELECT f.id FROM follows f
      JOIN organizers o ON o.id = f.organizer_id
      WHERE f.user_id = o.user_id
    )
  `);

  const row = await get("SELECT COUNT(*) as count FROM users");
  if (row && row.count > 0) {
// DB đã seed từ trước (ví dụ user đã tự đăng ký / nhắn tin thật) - không xóa gì cả,
// nhưng vẫn cần đảm bảo các user/organizer/event demo mới (org-3..org-6, evt-8..evt-11)
// được thêm vào nếu DB này được tạo trước khi các danh tính demo đó tồn tại.
    await ensureExtraDemoIdentities();
    return;
  }

  console.log("Seeding initial mock data...");

  const pass = bcrypt.hashSync("password123", 8);
  const adminPass = bcrypt.hashSync("admin123", 8);

  for (const [id, full_name, email, profile_pic_url, interests, about_me, following_count, followers_count, is_admin] of USERS) {
    await run(
      `INSERT INTO users (id, full_name, email, password, profile_pic_url, interests, about_me, following_count, followers_count, is_admin) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, full_name, email, is_admin ? adminPass : pass, profile_pic_url, interests, about_me, following_count, followers_count, is_admin]
    );
  }

  for (const row of ORGANIZERS) {
    await run(
      `INSERT INTO organizers (id, user_id, organizer_name, bio, events_count, followers_count, total_views) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      row
    );
  }

  for (const row of EVENTS) {
    await run(
      `INSERT INTO events (id, host_id, title, description, category, price, start_time, end_time, location_name, latitude, longitude, cover_image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      row
    );
  }

  for (const row of REVIEWS) {
    await run(`INSERT INTO reviews (id, organizer_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)`, row);
  }

  for (const row of NOTIFICATIONS) {
    await run(
      `INSERT INTO notifications (id, user_id, actor_name, actor_avatar, type, title, content, event_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      row
    );
  }

  console.log("Mock data seeded successfully.");
}

initDb().catch((err) => {
  console.error("Database initialization failed:", err);
});

module.exports = db;

