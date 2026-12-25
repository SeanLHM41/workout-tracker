-- Adds passwords and login sessions.
-- Run once: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/003_auth.sql
BEGIN;

-- NULL means no password has been set, so that user can't log in yet
ALTER TABLE users ADD COLUMN password_hash text;

-- 'Sean' and 'sean' are the same account
CREATE UNIQUE INDEX users_username_lower_key ON users (LOWER(username));

-- Only a hash of each token is stored, so a leaked database can't be used to log in
CREATE TABLE sessions (
    token_hash text PRIMARY KEY,
    user_id    integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

COMMIT;
