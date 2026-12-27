import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type Db = DatabaseSync;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meetings (
  id TEXT PRIMARY KEY,
  owner INTEGER NOT NULL,
  title TEXT,
  context TEXT,
  started_at INTEGER NOT NULL,
  ended_at INTEGER,
  last_activity INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS meetings_owner ON meetings(owner, last_activity);
CREATE TABLE IF NOT EXISTS segments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  ts REAL NOT NULL,
  track TEXT NOT NULL,
  speaker TEXT,
  text TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS segments_meeting ON segments(meeting_id, id);
CREATE TABLE IF NOT EXISTS cursors (
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  session TEXT NOT NULL,
  last_id INTEGER NOT NULL,
  PRIMARY KEY (meeting_id, session)
);
CREATE TABLE IF NOT EXISTS usage (
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  track TEXT NOT NULL,
  seconds REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (meeting_id, track)
);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
`;

export function openDb(path: string): Db {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  return db;
}
