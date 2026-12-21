-- Never bind ownership to a typed email, domain or project name.
CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  school TEXT NOT NULL,
  created INTEGER NOT NULL
) STRICT;
CREATE TABLE passkeys (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  public_key BLOB NOT NULL,
  counter INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE INDEX passkeys_by_user ON passkeys(user_id);

CREATE TABLE challenges (
  token TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('register','login','close')),
  challenge TEXT NOT NULL,
  user_id TEXT,
  school TEXT,
  expires INTEGER NOT NULL
) STRICT;
CREATE INDEX challenges_expiry ON challenges(expires);

CREATE TABLE sessions (
  token TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
) STRICT;
CREATE INDEX sessions_by_user ON sessions(user_id);
CREATE INDEX sessions_expiry ON sessions(expires);

CREATE TABLE projects (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  updated INTEGER NOT NULL,
  bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 1048576),
  content TEXT NOT NULL
) STRICT;
CREATE INDEX projects_by_user ON projects(user_id, updated);

-- No identifiers, addresses, referrers, projects, or event-level logs.
CREATE TABLE usage (
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, event)
) STRICT, WITHOUT ROWID;
