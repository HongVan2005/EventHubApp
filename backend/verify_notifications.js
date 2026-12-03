const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./eventhub.sqlite");

db.all(`
  SELECT id, user_id, actor_name, title, content
  FROM notifications
  ORDER BY created_at DESC
`, (err, rows) => {
  if (err) console.error(err);
  else console.table(rows);

  db.close();
});
