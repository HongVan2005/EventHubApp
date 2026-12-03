const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const path = require("path");

const dbPath = path.join(__dirname, "eventhub.sqlite");
const backupPath = path.join(
  __dirname,
  `eventhub_backup_${new Date().toISOString().replace(/[:.]/g, "-")}.sqlite`
);

fs.copyFileSync(dbPath, backupPath);
console.log("Da sao luu database:", backupPath);

const db = new sqlite3.Database(dbPath);

const nameMap = {
  "Ashfak Sayem": "VanAdmin",
  "David Silbia": "James Wilson",
  "Alex Lee": "William Brown",
  "Micheal Ulasi": "Ethan Taylor",
  "Cristofer": "Daniel Miller",
  "Rocks Velkeinjen": "Lucas Anderson",
  "Roman Kutepov": "Henry Thomas"
};

db.serialize(() => {
  db.run("BEGIN TRANSACTION");

  db.run(`
    UPDATE organizers
    SET organizer_name = (
      SELECT full_name
      FROM users
      WHERE users.id = organizers.user_id
    )
    WHERE user_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM users WHERE users.id = organizers.user_id
    )
  `, function (err) {
    if (err) console.error("Loi cap nhat organizers:", err.message);
    else console.log("So nha to chuc duoc dong bo:", this.changes);
  });

  const updateNotification = db.prepare(`
    UPDATE notifications
    SET actor_name = ?
    WHERE actor_name = ?
  `);

  for (const [oldName, newName] of Object.entries(nameMap)) {
    updateNotification.run(newName, oldName, function (err) {
      if (err) console.error("Loi cap nhat thong bao:", err.message);
      else if (this.changes > 0) {
        console.log(`Thong bao: ${oldName} -> ${newName}: ${this.changes} dong`);
      }
    });
  }

  updateNotification.finalize(() => {
    db.run("COMMIT", (err) => {
      if (err) console.error("Loi COMMIT:", err.message);

      db.all(`
        SELECT o.id, o.organizer_name, u.full_name, u.email
        FROM organizers o
        LEFT JOIN users u ON u.id = o.user_id
        ORDER BY o.id
      `, (err, rows) => {
        if (err) console.error(err.message);
        else {
          console.log("\n===== DANH SACH NHA TO CHUC =====");
          console.table(rows);
        }

        db.all(`
          SELECT id, user_id, actor_name, title
          FROM notifications
          ORDER BY created_at DESC
          LIMIT 30
        `, (err, rows) => {
          if (err) console.error(err.message);
          else {
            console.log("\n===== THONG BAO MOI NHAT =====");
            console.table(rows);
          }
          db.close();
        });
      });
    });
  });
});
