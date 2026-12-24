CREATE TABLE projects (id INTEGER PRIMARY KEY AUTOINCREMENT, city TEXT NOT NULL, name TEXT NOT NULL, developer TEXT NOT NULL, address TEXT NOT NULL, completion TEXT NOT NULL, price TEXT NOT NULL, details TEXT NOT NULL, source TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE prices (city TEXT PRIMARY KEY, new_price INTEGER NOT NULL CHECK(new_price>0), resale_price INTEGER NOT NULL CHECK(resale_price>0));
--> statement-breakpoint
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
