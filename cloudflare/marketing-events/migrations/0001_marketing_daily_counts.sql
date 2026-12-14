CREATE TABLE IF NOT EXISTS marketing_daily_counts (
  day TEXT NOT NULL,
  event TEXT NOT NULL CHECK (event IN (
    'page_view', 'signup_open', 'signup_submit',
    'signup_success', 'signup_duplicate', 'signup_error'
  )),
  path TEXT NOT NULL CHECK (path IN (
    '/', '/features/', '/voice-navigation/', '/android-beta/',
    '/iphone/', '/safety/', '/privacy/', '/terms/',
    '/account-deletion/', '/philosophy/', '/other/'
  )),
  source TEXT NOT NULL CHECK (source IN (
    'facebook', 'instagram', 'tiktok', 'youtube', 'chatgpt',
    'organic_social', 'direct', 'other', 'test'
  )),
  medium TEXT NOT NULL CHECK (medium IN (
    'short_video', 'organic_social', 'bio', 'referral', 'direct', 'test'
  )),
  campaign TEXT NOT NULL CHECK (campaign IN (
    'first-wave', 'retention_brenda_20261102', 'retention_graham_20261102',
    'retention_marty_20261102', 'personality_battle',
    'retention_hal_20261101', 'retention_roxie_20261103',
    'qa_signup_20261030', 'other'
  )),
  events INTEGER NOT NULL DEFAULT 1 CHECK (events > 0),
  PRIMARY KEY (day, event, path, source, medium, campaign)
);

CREATE INDEX IF NOT EXISTS idx_marketing_daily_counts_day
  ON marketing_daily_counts(day);
