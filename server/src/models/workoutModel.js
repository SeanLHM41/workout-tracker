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
