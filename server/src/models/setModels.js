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

export const updateSet = async (setId, userId, weightKg, reps, restSeconds, comment) => {
    const result = await pool.query(
        `UPDATE sets
         SET weight_kg = $3, reps = $4, rest_seconds = $5, comment = $6
         FROM workouts
         WHERE sets.id = $1
           AND sets.workout_id = workouts.id
           AND workouts.user_id = $2
         RETURNING sets.id, sets.exercise_id, sets.set_number, sets.weight_kg, sets.reps, sets.rest_seconds, sets.comment`,
        [setId, userId, weightKg, reps, restSeconds, comment]
    );
    return result.rows[0];
}

