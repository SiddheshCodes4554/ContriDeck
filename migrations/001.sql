PRAGMA foreign_keys=ON;
PRAGMA journal_mode=WAL;
PRAGMA busy_timeout=5000;
PRAGMA secure_delete=ON;

BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  login TEXT NOT NULL,
  credential BLOB,
  preferences TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(preferences)),
  attempted INTEGER,
  synced INTEGER,
  reconciled INTEGER,
  due INTEGER NOT NULL DEFAULT 0,
  failures INTEGER NOT NULL DEFAULT 0,
  warning TEXT
) STRICT;
CREATE INDEX IF NOT EXISTS users_due ON users(due);
CREATE TABLE IF NOT EXISTS sessions (
  digest TEXT PRIMARY KEY,
  owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS sessions_owner ON sessions(owner,expires);
CREATE TABLE IF NOT EXISTS authorizations (
  digest TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS contributions (
  owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  node TEXT NOT NULL,
  record TEXT NOT NULL CHECK(json_valid(record)),
  PRIMARY KEY(owner,node)
) STRICT;
PRAGMA user_version=1;
COMMIT;
