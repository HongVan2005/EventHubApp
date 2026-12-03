const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");

const dbPath = "./eventhub.sqlite";
const backupPath = `./eventhub_before_notification_title_fix_${Date.now()}.sqlite`;

fs.copyFileSync(dbPath, backupPath);
console.log("Da sao luu:", backupPath);

const db = new sqlite3.Database(dbPath);

const names = {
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

  const stmt = db.prepare(
    "UPDATE notifications SET title = ? WHERE TRIM(title) = ?"
  );

  for (const [oldName, newName] of Object.entries(names)) {
    stmt.run(newName, oldName, function (err) {
      if (err) console.error("Loi:", err.message);
      else if (this.changes) {
        console.log(`${oldName} -> ${newName}: ${this.changes} thong bao`);
      }
    });
  }

  stmt.finalize(() => {
    db.run("COMMIT", (err) => {
      if (err) console.error("Loi COMMIT:", err.message);

      db.all(`
        SELECT id, user_id, actor_name, title, content
        FROM notifications
        ORDER BY created_at DESC
      `, (err, rows) => {
        if (err) console.error(err.message);
        else console.table(rows);
        db.close();
      });
    });
  });
});
