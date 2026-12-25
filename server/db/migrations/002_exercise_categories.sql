-- Switches exercise categories to Push / Pull / Legs / Core, matching the design.
-- Run once: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/002_exercise_categories.sql
BEGIN;

UPDATE exercises
SET category = CASE
    WHEN category IN ('Chest', 'Shoulders') THEN 'Push'
    WHEN category = 'Back' THEN 'Pull'
    WHEN category = 'Arms' AND name ILIKE '%curl%' THEN 'Pull'
    WHEN category = 'Arms' THEN 'Push'
    ELSE category
END;

COMMIT;
