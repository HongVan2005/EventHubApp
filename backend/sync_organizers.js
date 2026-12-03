const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./eventhub.sqlite");

db.serialize(() => {
  db.run("BEGIN IMMEDIATE");

  db.run(`
    UPDATE organizers
    SET organizer_name = (
      SELECT full_name
      FROM users
      WHERE users.id = organizers.user_id
    )
    WHERE user_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM users
        WHERE users.id = organizers.user_id
      )
  `, function(err) {
    if (err) {
      console.error("Loi:", err.message);
      db.run("ROLLBACK", () => db.close());
      return;
    }

    console.log("So ho so organizer da cap nhat:", this.changes);

    db.run("COMMIT", err => {
      if (err) console.error(err);
      else console.log("Da dong bo ten organizer thanh cong.");
      db.close();
    });
  });
});
