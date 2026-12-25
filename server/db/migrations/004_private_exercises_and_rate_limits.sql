-- Makes custom exercises private, and stores login limits in the database.
-- Run once: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/004_private_exercises_and_rate_limits.sql
BEGIN;

-- NULL = built in, so everyone sees it. Otherwise only that user does.
ALTER TABLE exercises ADD COLUMN user_id integer REFERENCES users(id) ON DELETE CASCADE;

-- Two people can each have their own 'Weighted dips'
ALTER TABLE exercises DROP CONSTRAINT exercises_name_key;
CREATE UNIQUE INDEX exercises_owner_name_key ON exercises (COALESCE(user_id, 0), LOWER(name));

CREATE TABLE rate_limits (
    key       text PRIMARY KEY,
    hits      integer NOT NULL,
    resets_at timestamptz NOT NULL
);

COMMIT;
