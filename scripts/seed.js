// Peuple la base avec des données de démonstration. Usage: npm run db:seed
// Écrit directement en SQL brut (pas de dépendance à la compilation TypeScript).
const Database = require("better-sqlite3");
const path = require("node:path");
const fs = require("node:fs");

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "app.db");
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'EUR',
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS holdings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    asset_type TEXT NOT NULL,
    symbol TEXT NOT NULL,
    name TEXT,
    quantity REAL NOT NULL,
    last_price REAL,
    last_price_at TEXT
  );
  CREATE TABLE IF NOT EXISTS snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    value REAL NOT NULL,
    UNIQUE(account_id, date)
  );
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT,
    created_at TEXT NOT NULL
  );
`);

const now = new Date().toISOString();
const insertAccount = db.prepare(
  "INSERT INTO accounts (name, type, currency, created_at) VALUES (?, ?, 'EUR', ?)"
);
const insertSnapshot = db.prepare(
  "INSERT OR REPLACE INTO snapshots (account_id, date, value) VALUES (?, ?, ?)"
);
const insertHolding = db.prepare(
  "INSERT INTO holdings (account_id, asset_type, symbol, name, quantity, last_price, last_price_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
);

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

const checking = insertAccount.run("Compte courant", "CHECKING", now).lastInsertRowid;
[180, 120, 60, 30, 0].forEach((n, i) =>
  insertSnapshot.run(checking, daysAgo(n), 1800 + i * 150)
);

const savings = insertAccount.run("Livret A", "SAVINGS", now).lastInsertRowid;
[180, 90, 0].forEach((n, i) => insertSnapshot.run(savings, daysAgo(n), 8000 + i * 500));

const brokerage = insertAccount.run("PEA", "BROKERAGE", now).lastInsertRowid;
insertHolding.run(brokerage, "ETF", "CW8.PA", "Amundi MSCI World", 15, 450, now);
insertSnapshot.run(brokerage, daysAgo(0), 15 * 450);

const crypto = insertAccount.run("Portefeuille crypto", "CRYPTO", now).lastInsertRowid;
insertHolding.run(crypto, "CRYPTO", "bitcoin", "Bitcoin", 0.05, 55000, now);
insertSnapshot.run(crypto, daysAgo(0), 0.05 * 55000);

const loan = insertAccount.run("Prêt immobilier", "LOAN", now).lastInsertRowid;
insertSnapshot.run(loan, daysAgo(0), 120000);

console.log("Données de démonstration insérées dans", DB_PATH);
