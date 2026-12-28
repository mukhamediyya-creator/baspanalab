ALTER TABLE users ADD COLUMN google_sub TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX users_google_sub ON users(google_sub);
