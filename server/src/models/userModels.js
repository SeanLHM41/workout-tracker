import pool from "../db/pool.js";

export const getAllUsers = async () => {
    const results = await pool.query('SELECT * FROM users');
    return results.rows;
}

export const getUserById = async (id) => {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0];
}