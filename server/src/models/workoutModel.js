import pool from "../db/pool.js";

export const createWorkout = async (user_id, name, workout_date, note) => {
    const result = await pool.query('INSERT INTO workouts (user_id, name, workout_date, note) VALUES ($1, $2, COALESCE($3, CURRENT_DATE), $4) RETURNING id, name, workout_date, note, created_at', [user_id, name, workout_date, note]);
    return result.rows[0];
}


export const getWorkoutsByUser = async (user_id) => {
    const results = await pool.query('SELECT id, name, workout_date, note, created_at FROM workouts WHERE user_id = $1 ORDER BY workout_date DESC, created_at DESC', [user_id]);
    return results.rows;
}

export const getWorkoutById = async (id, user_id) => {
    const results = await pool.query('SELECT id, name, workout_date, note, created_at FROM workouts WHERE id = $1 AND user_id = $2', [id,user_id]);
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
         ORDER BY sets.exercise_id, sets.set_number`,
        [workoutId]
    );
    return result.rows;
};

export const deleteWorkout = async (id, userId) => {
    const result = await pool.query('DELETE FROM workouts WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId]);
    return result.rows[0];
}
