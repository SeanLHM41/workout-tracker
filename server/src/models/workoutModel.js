import pool from "../db/pool.js";

export const createWorkout = async (user_id, name, workout_date, note) => {
    const result = await pool.query('INSERT INTO workouts (user_id, name, workout_date, note) VALUES ($1, $2, COALESCE($3, CURRENT_DATE), $4) RETURNING id, name, workout_date, note, started_at, finished_at, created_at', [user_id, name, workout_date, note]);
    return result.rows[0];
}


// Each workout comes with a summary of its sets for the Today and History lists.
// exercise_names is in the order the exercises were first logged.
export const getWorkoutsByUser = async (user_id) => {
    const results = await pool.query(
        `SELECT
            w.id, w.name, w.workout_date, w.note, w.started_at, w.finished_at, w.created_at,
            COALESCE(summary.set_count, 0) AS set_count,
            COALESCE(summary.comment_count, 0) AS comment_count,
            COALESCE(summary.exercise_names, '{}') AS exercise_names
         FROM workouts w
         LEFT JOIN (
            SELECT
                per_exercise.workout_id,
                SUM(per_exercise.set_count)::int AS set_count,
                SUM(per_exercise.comment_count)::int AS comment_count,
                ARRAY_AGG(exercises.name ORDER BY per_exercise.first_set_id) AS exercise_names
            FROM (
                SELECT
                    sets.workout_id,
                    sets.exercise_id,
                    COUNT(*) AS set_count,
                    COUNT(sets.comment) AS comment_count,
                    MIN(sets.id) AS first_set_id
                FROM sets
                JOIN workouts ON workouts.id = sets.workout_id
                WHERE workouts.user_id = $1
                GROUP BY sets.workout_id, sets.exercise_id
            ) per_exercise
            JOIN exercises ON exercises.id = per_exercise.exercise_id
            GROUP BY per_exercise.workout_id
         ) summary ON summary.workout_id = w.id
         WHERE w.user_id = $1
         ORDER BY w.workout_date DESC, w.created_at DESC`,
        [user_id]
    );
    return results.rows;
}

export const getWorkoutById = async (id, user_id) => {
    const results = await pool.query('SELECT id, name, workout_date, note, started_at, finished_at, created_at FROM workouts WHERE id = $1 AND user_id = $2', [id,user_id]);
    return results.rows[0];
}

export const getSetsByWorkout = async (workoutId) => {
    const result = await pool.query(
        `SELECT
            sets.id,
            sets.exercise_id,
            exercises.name AS exercise_name,
            sets.set_number,
            sets.weight_kg,
            sets.reps,
            sets.rest_seconds,
            sets.comment
         FROM sets
         JOIN exercises ON sets.exercise_id = exercises.id
         WHERE sets.workout_id = $1
         ORDER BY MIN(sets.id) OVER (PARTITION BY sets.exercise_id), sets.set_number`,
        [workoutId]
    );
    return result.rows;
};

export const deleteWorkout = async (id, userId) => {
    const result = await pool.query('DELETE FROM workouts WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId]);
    return result.rows[0];
}

// name: undefined keeps the current one. note: undefined keeps it, null clears it.
// Finishing twice keeps the first finish time.
export const updateWorkout = async (id, userId, { name, note, finished }) => {
    const result = await pool.query(
        `UPDATE workouts
         SET name = COALESCE($3, name),
             note = CASE WHEN $4::boolean THEN $5 ELSE note END,
             finished_at = CASE WHEN $6::boolean THEN COALESCE(finished_at, now()) ELSE finished_at END
         WHERE id = $1 AND user_id = $2
         RETURNING id, name, workout_date, note, started_at, finished_at, created_at`,
        [id, userId, name ?? null, note !== undefined, note ?? null, finished === true]
    );
    return result.rows[0];
}
