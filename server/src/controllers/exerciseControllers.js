import { getAllExercises, getExerciseById, findExerciseByName, createExercise} from "../models/exerciseModels.js";

const CATEGORIES = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'];

export const getExercises = async (req, res) => {
    const exercises = await getAllExercises();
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

    const exercise = await getExerciseById(id);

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

export const addExercise = async (req, res) => {
    const { name, category } = req.body ?? {};

    const regex = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;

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
        const err = new Error('Exercise name can only contain letters, spaces, hyphens and apostrophes');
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

    // Duplicate check, ignoring capital letters
    const existing = await findExerciseByName(trimmedName);

    if (existing) {
        const err = new Error(`${existing.name} already exists`);
        err.status = 409;
        throw err;
    }

    const newExercise = await createExercise(trimmedName, validCategory);

    res.status(201).json({
        success: true,
        data: newExercise
    });
};