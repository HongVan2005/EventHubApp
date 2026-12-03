const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./eventhub.sqlite");

db.all(`
  SELECT
    o.id AS organizer_id,
    o.user_id,
    o.organizer_name,
    u.full_name AS account_name,
    u.email,
    COUNT(e.id) AS event_count
  FROM organizers o
  LEFT JOIN users u ON u.id = o.user_id
  LEFT JOIN events e ON e.host_id = o.id
  GROUP BY o.id
`, (err, rows) => {
  if (err) console.error(err);
  else console.table(rows);
  db.close();
});
