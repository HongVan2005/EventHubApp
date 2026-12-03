const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./eventhub.sqlite");

db.all(`
  SELECT o.id, o.organizer_name, u.full_name, u.email
  FROM organizers o
  LEFT JOIN users u ON u.id = o.user_id
  ORDER BY o.id
`, (err, rows) => {
  if (err) console.error(err);
  else console.table(rows);

  db.close();
});
