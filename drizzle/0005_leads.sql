CREATE TABLE leads (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 kind TEXT NOT NULL CHECK(kind IN ('flat','match','partner')),
 name TEXT NOT NULL,
 phone TEXT NOT NULL,
 project TEXT NOT NULL DEFAULT '',
 rooms INTEGER,
 company TEXT NOT NULL DEFAULT '',
 page TEXT NOT NULL DEFAULT '',
 lang TEXT NOT NULL DEFAULT 'kk',
 status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','called','passed','deal','closed')),
 comment TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX leads_created ON leads(created_at);
