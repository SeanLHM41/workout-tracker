import { getExerciseById } from '../models/exerciseModels.js';
import { createSet, deleteSet, updateSet } from '../models/setModels.js';
import { getWorkoutById } from '../models/workoutModel.js';

// Creates an error with a status, for the error handler to send
const httpError = (status, message) => {
    const err = new Error(message);
    err.status = status;
    return err;
};

const isPositiveInt = (value) => Number.isInteger(value) && value > 0;

// Shared checks for the values you can set when adding OR editing a set.
// Throws a 400 if anything is wrong, otherwise returns the cleaned values.
const validateSetValues = ({ weightKg, reps, restSeconds, comment }) => {
    if (!isPositiveInt(reps)) {
        throw httpError(400, 'reps must be a positive whole number');
    }
    if (typeof weightKg !== 'number' || !Number.isFinite(weightKg) || weightKg < 0 || weightKg > 999.99) {
        throw httpError(400, 'weightKg must be a number from 0 to 999.99');
    }

    let validRest = null;
    if (restSeconds !== undefined && restSeconds !== null) {
        if (!Number.isInteger(restSeconds) || restSeconds < 0) {
            throw httpError(400, 'restSeconds must be a whole number, 0 or more');
        }
        validRest = restSeconds;
    }

    let validComment = null;
    if (comment !== undefined && comment !== null) {
        if (typeof comment !== 'string') {
            throw httpError(400, 'comment must be text');
        }
        const trimmed = comment.trim();
        if (trimmed.length > 200) {
            throw httpError(400, 'comment must be 200 characters or fewer');
        }
        if (trimmed !== '') {
            validComment = trimmed;
        }
    }

    return { weightKg, reps, restSeconds: validRest, comment: validComment };
};

export const addSet = async (req, res) => {
    const workoutId = Number(req.params.id);
    const userId = req.userId;
    const body = req.body ?? {};
    const { exerciseId, setNumber } = body;

    // 1. Validate everything before touching the database
    if (!isPositiveInt(workoutId)) {
        throw httpError(400, 'Workout id must be a positive whole number');
    }
    if (!isPositiveInt(exerciseId)) {
        throw httpError(400, 'exerciseId must be a positive whole number');
    }
    if (!isPositiveInt(setNumber)) {
        throw httpError(400, 'setNumber must be a positive whole number');
    }

    const values = validateSetValues(body);

    // 2. Check the workout is yours, and the exercise exists
    const workout = await getWorkoutById(workoutId, userId);
    if (!workout) {
        throw httpError(404, 'Workout not found');
    }

    const exercise = await getExerciseById(exerciseId, userId);
    if (!exercise) {
        throw httpError(404, 'Exercise not found');
    }

    // 3. Save it, turning a duplicate set number into a 409
    let newSet;
    try {
        newSet = await createSet(
            workoutId, exerciseId, setNumber,
            values.weightKg, values.reps, values.restSeconds, values.comment
        );
    } catch (err) {
        if (err.code === '23505') {
            throw httpError(409, `Set ${setNumber} already exists for ${exercise.name} in this workout`);
        }
        throw err; // anything else still goes to the error handler as a 500
    }

    res.status(201).json({
        success: true,
        data: newSet
    });
};

export const removeSet = async (req, res) => {
    const id = Number(req.params.id);
    const userId = req.userId;

    if (!isPositiveInt(id)) {
        throw httpError(400, 'Set id must be a positive whole number');
    }

    const set = await deleteSet(id, userId);

    if (!set) {
        throw httpError(404, 'Set not found');
    }

    res.status(204).send();
};

export const editSet = async (req, res) => {
    const setId = Number(req.params.id); 
    const userId = req.userId;

    const body = req.body ?? {};

    if (!isPositiveInt(setId)) {
        throw httpError(400, 'Set id must be a positive whole number');
    }

    const values = validateSetValues(body);

    // Only updates if the set belongs to one of your workouts
    const updated = await updateSet(
        setId, userId,
        values.weightKg, values.reps, values.restSeconds, values.comment
    );

    if (!updated) {
        throw httpError(404, 'Set not found');
    }

    res.status(200).json({
        success: true,
        data: updated
    });
};