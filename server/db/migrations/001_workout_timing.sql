-- Adds start/finish times to workouts. finished_at is NULL while in progress.
-- Run once: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_workout_timing.sql
BEGIN;

ALTER TABLE workouts
    ADD COLUMN started_at timestamptz,
    ADD COLUMN finished_at timestamptz;

-- Existing workouts: the closest thing we have to a start time
UPDATE workouts SET started_at = created_at;

ALTER TABLE workouts
    ALTER COLUMN started_at SET DEFAULT now(),
    ALTER COLUMN started_at SET NOT NULL,
    ADD CONSTRAINT workouts_finished_after_started CHECK (finished_at >= started_at);

COMMIT;
