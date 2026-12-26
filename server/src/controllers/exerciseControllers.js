import { getAllExercises, getExerciseById, findExerciseByName, createExercise, updateExercise, deleteExercise, getPersonalBests, getExerciseSessions } from "../models/exerciseModels.js";

const CATEGORIES = ['Push', 'Pull', 'Legs', 'Core'];

// Progress screen ranges, in months. null = all time.
const RANGES = { '1M': 1, '3M': 3, '1Y': 12, 'All': null };

export const getExercises = async (req, res) => {
    let excludeWorkoutId = null;

    if (req.query.excludeWorkout !== undefined) {
        excludeWorkoutId = Number(req.query.excludeWorkout);

        if (!Number.isInteger(excludeWorkoutId) || excludeWorkoutId <= 0) {
            const err = new Error('excludeWorkout must be a positive whole number');
            err.status = 400;
            throw err;
        }
    }

    const exercises = await getAllExercises(req.userId, excludeWorkoutId);
    res.status(200).json({
        success: true,
        data: exercises
    })
}

export const getExercise = async (req,res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0){
        const err = new Error('Exercise id must be a positive whole number');
        err.status = 400;
        throw err;
    }

    const exercise = await getExerciseById(id, req.userId);

     if (!exercise) {
        const err = new Error('Exercise not found');
        err.status = 404;
        throw err;
    }

    res.status(200).json({
        success: true,
        data: exercise
    });
}

// Shared checks for adding OR editing an exercise.
// Throws a 400 if anything is wrong, otherwise returns the cleaned values.
const validateExercise = ({ name, category }) => {
    // Words joined by a space, apostrophe, hyphen or " - ", with optional (brackets) after the first word
    const regex = /^[A-Za-z]+(?:(?: - |[ '-])[A-Za-z]+| ?\([A-Za-z]+(?:(?: - |[ '-])[A-Za-z]+)*\))*$/;

    // Name: required, text, not blank, 50 characters max
    if (typeof name !== 'string' || name.trim() === '') {
        const err = new Error('Exercise name is required');
        err.status = 400;
        throw err;
    }

    const trimmedName = name.trim();

    if (trimmedName.length > 50) {
        const err = new Error('Exercise name must be 50 characters or fewer');
        err.status = 400;
        throw err;
    }

    if(!regex.test(trimmedName)){
        const err = new Error('Exercise name can only contain letters, spaces, hyphens, apostrophes and brackets, like Shoulder Press - Nautilus or Shoulder Press (Nautilus)');
        err.status = 400;
        throw err;
    }

    // Category: optional, but must be on the list if sent
    let validCategory = null;

    if (category !== undefined && category !== null) {
        if (typeof category !== 'string' || !CATEGORIES.includes(category)) {
            const err = new Error(`Category must be one of: ${CATEGORIES.join(', ')}`);
            err.status = 400;
            throw err;
        }
        validCategory = category;
    }

    return { name: trimmedName, category: validCategory };
};

export const addExercise = async (req, res) => {
    const { name: trimmedName, category: validCategory } = validateExercise(req.body ?? {});

    // Duplicate check, ignoring capital letters
    const existing = await findExerciseByName(trimmedName, req.userId);

    if (existing) {
        const err = new Error(`${existing.name} already exists`);
        err.status = 409;
        throw err;
    }

    const newExercise = await createExercise(trimmedName, validCategory, req.userId);

    res.status(201).json({
        success: true,
        data: newExercise
    });
};

// Built-in exercises are shared by everyone, so nobody can change them
const notYours = () => {
    const err = new Error('You can only change exercises you created');
    err.status = 404;
    return err;
};

const readId = (req) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        const err = new Error('Exercise id must be a positive whole number');
        err.status = 400;
        throw err;
    }
    return id;
};

export const editExercise = async (req, res) => {
    const id = readId(req);
    const { name, category } = validateExercise(req.body ?? {});

    const existing = await findExerciseByName(name, req.userId);

    if (existing && existing.id !== id) {
        const err = new Error(`${existing.name} already exists`);
        err.status = 409;
        throw err;
    }

    const updated = await updateExercise(id, req.userId, name, category);
    if (!updated) throw notYours();

    res.status(200).json({
        success: true,
        data: updated
    });
};

export const removeExercise = async (req, res) => {
    const id = readId(req);

    let deleted;
    try {
        deleted = await deleteExercise(id, req.userId);
    } catch (err) {
        // The database refuses to delete an exercise that has sets
        if (err.code === '23503') {
            const inUse = new Error("You've logged sets with this exercise, so it can't be deleted. You can still change its name or category.");
            inUse.status = 409;
            throw inUse;
        }
        throw err;
    }
    if (!deleted) throw notYours();

    res.status(204).send();
};

export const getBests = async (req, res) => {
    const bests = await getPersonalBests(req.userId);
    res.status(200).json({
        success: true,
        data: bests
    });
};

export const getProgress = async (req, res) => {
    const id = Number(req.params.id);
    const range = req.query.range ?? '3M';

    if (!Number.isInteger(id) || id <= 0) {
        const err = new Error('Exercise id must be a positive whole number');
        err.status = 400;
        throw err;
    }

    if (!Object.hasOwn(RANGES, range)) {
        const err = new Error(`range must be one of: ${Object.keys(RANGES).join(', ')}`);
        err.status = 400;
        throw err;
    }

    const exercise = await getExerciseById(id, req.userId);

    if (!exercise) {
        const err = new Error('Exercise not found');
        err.status = 404;
        throw err;
    }

    const sessions = await getExerciseSessions(id, req.userId, RANGES[range]);

    res.status(200).json({
        success: true,
        data: { exercise, range, sessions }
    });
};
