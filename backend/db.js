/**
 * db.js — SQLite setup (better-sqlite3)
 * v3 schema with safe column migrations for existing databases.
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs   = require('fs');

const DB_PATH = path.join(__dirname, '../database/blood.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Create Tables (full v3 schema) ────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    email       TEXT    UNIQUE NOT NULL,
    password    TEXT    NOT NULL,
    role        TEXT    NOT NULL DEFAULT 'receiver',
    city        TEXT    DEFAULT '',
    phone       TEXT    DEFAULT '',
    blood_group TEXT    DEFAULT '',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS donors (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    blood_group TEXT    NOT NULL,
    city        TEXT    NOT NULL,
    phone       TEXT    NOT NULL,
    email       TEXT    DEFAULT '',
    age         INTEGER DEFAULT 0,
    available   INTEGER DEFAULT 1,
    user_id     INTEGER,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS requests (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_name         TEXT    NOT NULL,
    blood_group          TEXT    NOT NULL,
    city                 TEXT    NOT NULL,
    hospital             TEXT    NOT NULL,
    phone                TEXT    NOT NULL,
    units                INTEGER DEFAULT 1,
    urgency              TEXT    DEFAULT 'normal',
    status               TEXT    DEFAULT 'open',
    is_emergency         INTEGER DEFAULT 0,
    accepted_by_donor_id INTEGER DEFAULT NULL,
    accepted_by_name     TEXT    DEFAULT NULL,
    accepted_at          DATETIME DEFAULT NULL,
    receiver_email       TEXT    DEFAULT '',
    user_id              INTEGER,
    created_at           DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ── Safe migrations — add columns that may be missing in old databases ────────
// Each ALTER TABLE is wrapped in try/catch because SQLite throws if column exists.
const migrations = [
  "ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'receiver'",
  "ALTER TABLE users ADD COLUMN city TEXT DEFAULT ''",
  "ALTER TABLE users ADD COLUMN phone TEXT DEFAULT ''",
  "ALTER TABLE users ADD COLUMN blood_group TEXT DEFAULT ''",
  "ALTER TABLE requests ADD COLUMN is_emergency INTEGER DEFAULT 0",
  "ALTER TABLE requests ADD COLUMN accepted_by_donor_id INTEGER DEFAULT NULL",
  "ALTER TABLE requests ADD COLUMN accepted_by_name TEXT DEFAULT NULL",
  "ALTER TABLE requests ADD COLUMN accepted_at DATETIME DEFAULT NULL",
  "ALTER TABLE requests ADD COLUMN receiver_email TEXT DEFAULT ''",
];

migrations.forEach(sql => {
  try { db.exec(sql); }
  catch (_) { /* column already exists — safe to ignore */ }
});

// ── Verify all required columns exist (startup sanity check) ──────────────────
function hasColumn(table, col) {
  const info = db.prepare(`PRAGMA table_info(${table})`).all();
  return info.some(c => c.name === col);
}

const required = [
  ['requests', 'accepted_by_donor_id'],
  ['requests', 'accepted_by_name'],
  ['requests', 'accepted_at'],
  ['requests', 'receiver_email'],
  ['requests', 'is_emergency'],
  ['users',    'role'],
  ['users',    'blood_group'],
];

const missing = required.filter(([t, c]) => !hasColumn(t, c));
if (missing.length > 0) {
  console.error('\n❌ FATAL: Missing columns after migration:', missing);
  console.error('Fix: delete database/blood.db and restart the server.\n');
  process.exit(1);
}

console.log('✅ Database schema OK');

// ── Seed donors from donors.json if donors table is empty ─────────────────────
const donorCount = db.prepare('SELECT COUNT(*) as c FROM donors').get().c;
if (donorCount === 0) {
  const seedPath = path.join(__dirname, '../database/donors.json');
  if (fs.existsSync(seedPath)) {
    const list = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));
    const ins  = db.prepare(
      'INSERT INTO donors (name, blood_group, city, phone, email, age, available) VALUES (?,?,?,?,?,?,?)'
    );
    db.transaction(rows =>
      rows.forEach(d => ins.run(d.name, d.blood_group, d.city, d.phone, d.email||'', d.age||0, d.available?1:0))
    )(list);
    console.log(`✅ Seeded ${list.length} donors from donors.json`);
  }
}

module.exports = db;
