CREATE TABLE grants (
  id TEXT PRIMARY KEY NOT NULL,
  token TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('co-lead','coordinator')),
  expires INTEGER NOT NULL,
  visitor TEXT UNIQUE,
  issued_by TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE ornaments (
  visitor TEXT PRIMARY KEY NOT NULL,
  slot INTEGER NOT NULL UNIQUE CHECK(slot >= 0 AND slot < 100),
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  motif INTEGER NOT NULL CHECK(motif BETWEEN 0 AND 4),
  artwork TEXT,
  revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE letters (
  box INTEGER PRIMARY KEY CHECK(box BETWEEN 0 AND 4),
  visitor TEXT NOT NULL,
  message TEXT NOT NULL
);
