const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const dataDir = path.join(__dirname, "data");

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, "loylink.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phoneNumber TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT 'Guest',
    loyaltyPoints INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customerId INTEGER NOT NULL,
    restaurantId INTEGER NOT NULL DEFAULT 1,
    internetStatus TEXT NOT NULL DEFAULT 'BLOCKED',
    termsAccepted INTEGER NOT NULL DEFAULT 0,
    termsAcceptedAt TEXT,
    internetGrantedAt TEXT,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (customerId) REFERENCES customers(id)
  );
`);

const existing = db
  .prepare("SELECT id FROM customers WHERE phoneNumber = ?")
  .get("+963912345678");

if (!existing) {
  db.prepare(
    `INSERT INTO customers (phoneNumber, name, loyaltyPoints, createdAt)
     VALUES (?, ?, ?, ?)`
  ).run("+963912345678", "Rajesh", 120, new Date().toISOString());
}

function mapVisit(row) {
  if (!row) return null;

  return {
    id: row.id,
    customerId: row.customerId,
    restaurantId: row.restaurantId,
    internetStatus: row.internetStatus,
    termsAccepted: Boolean(row.termsAccepted),
    termsAcceptedAt: row.termsAcceptedAt,
    internetGrantedAt: row.internetGrantedAt,
    createdAt: row.createdAt,
  };
}

module.exports = { db, mapVisit };
