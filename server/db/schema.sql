-- The whole database, for setting up a new EMPTY one (such as the live site).
-- It already includes everything in db/migrations, so don't run those as well.
--   psql "<connection string>" -v ON_ERROR_STOP=1 -f db/schema.sql
BEGIN;

CREATE TABLE users (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username      text NOT NULL UNIQUE,
    created_at    timestamptz NOT NULL DEFAULT now(),
    password_hash text
);
CREATE UNIQUE INDEX users_username_lower_key ON users (LOWER(username));

CREATE TABLE sessions (
    token_hash text PRIMARY KEY,
    user_id    integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

CREATE TABLE rate_limits (
    key       text PRIMARY KEY,
    hits      integer NOT NULL,
    resets_at timestamptz NOT NULL
);

-- user_id NULL = built in, so everyone sees it. Otherwise only that user does.
CREATE TABLE exercises (
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       text NOT NULL,
    category   text,
    created_at timestamptz NOT NULL DEFAULT now(),
    user_id    integer REFERENCES users(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX exercises_owner_name_key ON exercises (COALESCE(user_id, 0), LOWER(name));

-- finished_at is NULL while a workout is in progress
CREATE TABLE workouts (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      integer NOT NULL REFERENCES users(id),
    name         text,
    workout_date date NOT NULL DEFAULT CURRENT_DATE,
    note         text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    started_at   timestamptz NOT NULL DEFAULT now(),
    finished_at  timestamptz,
    CONSTRAINT workouts_finished_after_started CHECK (finished_at >= started_at)
);

CREATE TABLE sets (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    workout_id   integer NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
    exercise_id  integer NOT NULL REFERENCES exercises(id),
    set_number   integer NOT NULL CHECK (set_number > 0),
    weight_kg    numeric(5,2) NOT NULL CHECK (weight_kg >= 0),
    reps         integer NOT NULL CHECK (reps > 0),
    rest_seconds integer CHECK (rest_seconds >= 0),
    comment      text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    UNIQUE (workout_id, exercise_id, set_number)
);

INSERT INTO exercises (name, category) VALUES
    ('Bench press', 'Push'),
    ('Incline dumbbell press', 'Push'),
    ('Overhead press', 'Push'),
    ('Lateral raise', 'Push'),
    ('Tricep pushdown', 'Push'),
    ('Cable fly', 'Push'),
    ('Bicep curl', 'Pull'),
    ('Deadlift', 'Pull'),
    ('Barbell row', 'Pull'),
    ('Pull-up', 'Pull'),
    ('Lat pulldown', 'Pull'),
    ('Squat', 'Legs'),
    ('Romanian deadlift', 'Legs'),
    ('Leg press', 'Legs'),
    ('Calf raise', 'Legs'),
    ('Plank', 'Core'),
    ('Hanging leg raise', 'Core');

COMMIT;
