import pool from "../db/pool.js";

export const createSet = async (workoutId, exerciseId, setNumber, weightKg, reps, restSeconds, comment) => {
    const result = await pool.query(
        `INSERT INTO sets (workout_id, exercise_id, set_number, weight_kg, reps, rest_seconds, comment)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, exercise_id, set_number, weight_kg, reps, rest_seconds, comment`,
        [workoutId, exerciseId, setNumber, weightKg, reps, restSeconds, comment]
    );
    return result.rows[0];
};