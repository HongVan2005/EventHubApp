const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./eventhub.sqlite");

db.all(`
  SELECT
    s.id,
    s.event_id,
    s.sender_id,
    sender.full_name AS sender_name,
    sender.email AS sender_email,
    s.recipient_id,
    recipient.full_name AS recipient_name,
    recipient.email AS recipient_email,
    s.platform
  FROM shares_invites s
  LEFT JOIN users sender ON sender.id = s.sender_id
  LEFT JOIN users recipient ON recipient.id = s.recipient_id
  ORDER BY s.created_at DESC
  LIMIT 30
`, (err, rows) => {
  if (err) console.error(err);
  else console.table(rows);
  db.close();
});
