import { Database } from 'bun:sqlite';

const db = new Database('urls.db', { create: true});

db.run(`
    CREATE TABLE IF NOT EXISTS urls (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        code TEXT NOT NULL UNIQUE,
        original_url TEXT NOT NULL,
        clicks INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
`)

export default db;