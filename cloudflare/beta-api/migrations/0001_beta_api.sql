CREATE TABLE IF NOT EXISTS beta_signups (
 id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone_type TEXT NOT NULL CHECK(phone_type IN ('android','iphone')), country TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', source TEXT NOT NULL DEFAULT 'website', campaign TEXT, utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, backup_emailed_at TEXT, email_consent INTEGER NOT NULL DEFAULT 0 CHECK(email_consent IN (0,1)), consented_at TEXT, landing_url TEXT, referrer_url TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS beta_signups_email_unique ON beta_signups(lower(trim(email)));
CREATE INDEX IF NOT EXISTS beta_signups_created_at_idx ON beta_signups(created_at DESC);
CREATE INDEX IF NOT EXISTS beta_signups_status_idx ON beta_signups(status);
CREATE INDEX IF NOT EXISTS beta_signups_backup_pending_idx ON beta_signups(created_at) WHERE backup_emailed_at IS NULL;
CREATE TABLE IF NOT EXISTS beta_signup_rate_limits (ip_hash TEXT PRIMARY KEY NOT NULL, window_start TEXT NOT NULL, request_count INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS beta_signup_rate_limits_updated_idx ON beta_signup_rate_limits(updated_at);
CREATE TABLE IF NOT EXISTS beta_deletion_requests (id TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL, user_id TEXT, identity_verified INTEGER NOT NULL DEFAULT 0 CHECK(identity_verified IN (0,1)), status TEXT NOT NULL DEFAULT 'pending', requested_on TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, completed_at TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS beta_deletion_requests_email_day_unique ON beta_deletion_requests(email,requested_on);
CREATE INDEX IF NOT EXISTS beta_deletion_requests_day_idx ON beta_deletion_requests(requested_on);