import pool from "../db/pool.js";

// Every exercise, plus what this user did the last time they trained it.
// excludeWorkoutId skips one workout, so the log screen can ignore the current one.
export const getAllExercises = async (userId, excludeWorkoutId = null) => {
    const results = await pool.query(
        `SELECT
            e.id, e.name, e.category, e.user_id IS NOT NULL AS is_custom,
            last.workout_date AS last_date,
            COALESCE(last.sets, '[]') AS last_sets
         FROM exercises e
         LEFT JOIN LATERAL (
            SELECT
                w.workout_date,
                JSON_AGG(JSON_BUILD_OBJECT('weight_kg', s.weight_kg, 'reps', s.reps) ORDER BY s.set_number) AS sets
            FROM sets s
            JOIN workouts w ON w.id = s.workout_id
            WHERE s.exercise_id = e.id
              AND w.user_id = $1
              AND ($2::int IS NULL OR w.id <> $2)
            GROUP BY w.id
            ORDER BY w.workout_date DESC, w.started_at DESC
            LIMIT 1
         ) last ON true
         WHERE e.user_id IS NULL OR e.user_id = $1
         ORDER BY e.name ASC`,
        [userId, excludeWorkoutId]
    );
    return results.rows;
}

// Heaviest set per exercise (most reps breaks a tie), most recently trained first
export const getPersonalBests = async (userId) => {
    const results = await pool.query(
        `SELECT exercise_id, name, category, weight_kg, reps, workout_date
         FROM (
            SELECT DISTINCT ON (s.exercise_id)
                s.exercise_id, e.name, e.category, s.weight_kg::float AS weight_kg, s.reps, w.workout_date,
                MAX(w.workout_date) OVER (PARTITION BY s.exercise_id) AS last_date
            FROM sets s
            JOIN workouts w ON w.id = s.workout_id
            JOIN exercises e ON e.id = s.exercise_id
            WHERE w.user_id = $1
            ORDER BY s.exercise_id, s.weight_kg DESC, s.reps DESC, w.workout_date
         ) best
         ORDER BY last_date DESC, name`,
        [userId]
    );
    return results.rows;
}

// One row per workout that included this exercise, oldest first.
// months = null means all time.
export const getExerciseSessions = async (exerciseId, userId, months) => {
    const results = await pool.query(
        `SELECT
            w.id AS workout_id,
            w.workout_date,
            MAX(s.weight_kg)::float AS top_weight_kg,
            JSON_AGG(JSON_BUILD_OBJECT('weight_kg', s.weight_kg, 'reps', s.reps) ORDER BY s.set_number) AS sets
         FROM sets s
         JOIN workouts w ON w.id = s.workout_id
         WHERE s.exercise_id = $1
           AND w.user_id = $2
           AND ($3::int IS NULL OR w.workout_date >= CURRENT_DATE - MAKE_INTERVAL(months => $3))
         GROUP BY w.id
         ORDER BY w.workout_date, w.started_at`,
        [exerciseId, userId, months]
    );
    return results.rows;
}

// Built-in exercises, plus the user's own
export const getExerciseById = async (id, userId) => {
    const result = await pool.query('SELECT id, name, category FROM exercises WHERE id = $1 AND (user_id IS NULL OR user_id = $2)', [id, userId]);
    return result.rows[0];
}

export const findExerciseByName = async (name, userId) => {
    const result = await pool.query('SELECT id, name, category FROM exercises WHERE LOWER(name) = LOWER($1) AND (user_id IS NULL OR user_id = $2)', [name, userId]);
    return result.rows[0];
}

export const createExercise = async (name, category, userId) => {
    const result = await pool.query('INSERT INTO exercises (name, category, user_id) VALUES ($1, $2, $3) RETURNING id, name, category, true AS is_custom', [name, category, userId]);
    return result.rows[0];
}

// Both only touch the user's own exercises, never the built-in ones
export const updateExercise = async (id, userId, name, category) => {
    const result = await pool.query(
        'UPDATE exercises SET name = $3, category = $4 WHERE id = $1 AND user_id = $2 RETURNING id, name, category, true AS is_custom',
        [id, userId, name, category]
    );
    return result.rows[0];
}

export const deleteExercise = async (id, userId) => {
    const result = await pool.query('DELETE FROM exercises WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId]);
    return result.rows[0];
}
