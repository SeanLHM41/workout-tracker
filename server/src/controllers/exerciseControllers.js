import { getAllExercises, getExerciseById } from "../models/exerciseModels.js";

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