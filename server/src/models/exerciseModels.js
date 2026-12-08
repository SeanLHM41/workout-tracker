import pool from "../db/pool.js";

export const getAllExercises = async () => {
    const results = await pool.query("SELECT id, name, category FROM exercises ORDER BY name ASC");
    return results.rows;
}

export const getExerciseById = async (id) => {
    const result = await pool.query('SELECT id, name, category FROM exercises WHERE id = $1', [id]);
    return result.rows[0];
}