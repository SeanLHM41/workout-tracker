import pool from "../db/pool.js";

export const getAllExercises = async () => {
    const results = await pool.query("SELECT id, name, category FROM exercises ORDER BY name ASC");
    return results.rows;
}

export const getExerciseById = async (id) => {
    const result = await pool.query('SELECT id, name, category FROM exercises WHERE id = $1', [id]);
    return result.rows[0];
}

export const findExerciseByName = async (name) => {
    const result = await pool.query('SELECT id, category FROM exercises WHERE LOWER(name) = LOWER($1)', [name]);
    return result.rows[0];
}

export const createExercise = async (name, category) => {
    const result = await pool.query('INSERT INTO exercises (name, category) VALUES ($1, $2) RETURNING id, name, category', [name, category]);
    return result.rows[0];
}