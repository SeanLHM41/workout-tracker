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

export const deleteSet = async (setId, userId) => {
    const result = await pool.query(
        `DELETE FROM sets
         USING workouts
         WHERE sets.id = $1
           AND sets.workout_id = workouts.id
           AND workouts.user_id = $2
         RETURNING sets.id`,
        [setId, userId]
    );
    return result.rows[0];
};