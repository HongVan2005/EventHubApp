const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./eventhub.sqlite");

db.all(
  "SELECT name, sql FROM sqlite_master WHERE type = 'table' ORDER BY name",
  (err, rows) => {
    if (err) {
      console.error(err);
    } else {
      rows.forEach(row => {
        console.log("\n===== TABLE: " + row.name + " =====");
        console.log(row.sql);
      });
    }
    db.close();
  }
);
