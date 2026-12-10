import { DatabaseSync } from 'node:sqlite';

/** Opens the SQLite database and creates the schema if needed. Prices are stored in paise. */
export function openDb(file: string) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, role TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      venue TEXT NOT NULL, category TEXT NOT NULL, startsAt TEXT NOT NULL,
      priceCents INTEGER NOT NULL, seats INTEGER NOT NULL CHECK (seats >= 0));
    -- Event details are copied so booking history survives event deletion.
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY, userId INTEGER NOT NULL REFERENCES users(id),
      eventId INTEGER NOT NULL, eventName TEXT NOT NULL, tickets INTEGER NOT NULL,
      totalCents INTEGER NOT NULL, bookedAt TEXT NOT NULL, status TEXT NOT NULL);
  `);
  return db;
}
export type Db = ReturnType<typeof openDb>;
