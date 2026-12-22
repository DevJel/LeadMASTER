-- Separate demo visitor OTP flow; production administrator authentication remains unchanged.
CREATE TABLE IF NOT EXISTS demo_auth_challenges (
  id TEXT PRIMARY KEY,
  demo_email TEXT NOT NULL,
  visitor_name TEXT NOT NULL,
  visitor_email TEXT NOT NULL,
  otp_email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_demo_auth_challenges_expiry ON demo_auth_challenges(expires_at);
CREATE TABLE IF NOT EXISTS demo_login_audit (
  id TEXT PRIMARY KEY,
  demo_email TEXT NOT NULL,
  visitor_name TEXT,
  visitor_email TEXT,
  otp_email TEXT,
  event TEXT NOT NULL,
  ip TEXT,
  user_agent TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_demo_login_audit_created ON demo_login_audit(created_at DESC);
