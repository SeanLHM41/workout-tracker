    import { createWorkout, getWorkoutsByUser, getWorkoutById, getSetsByWorkout, deleteWorkout} from "../models/workoutModel.js";


    export const addWorkout = async (req, res) => {
        const {name, workout_date, note} = req.body ?? {};

        const userId = req.userId;

        // Name: required, text, not blank, 50 characters max
        if (typeof name !== 'string' || name.trim() === '') {
            const err = new Error('Workout name is required');
            err.status = 400;
            throw err;
        }

        const trimmedName = name.trim();

        if (trimmedName.length > 50) {
            const err = new Error('Workout name must be 50 characters or fewer');
            err.status = 400;
            throw err;
        }

        let validNote = null;

        if (note !== undefined && note !== null) {
            if (typeof note !== 'string') {
                const err = new Error('Note must be text');
                err.status = 400;
                throw err;
            }

            const trimmedNote = note.trim();

            if (trimmedNote.length > 500) {
                const err = new Error('Note must be 500 characters or fewer');
                err.status = 400;
                throw err;
            }

            if (trimmedNote !== '') {
                validNote = trimmedNote;
            }
        }

        const newWorkout = await createWorkout(userId,trimmedName, workout_date, validNote);

        res.status(201).json({
            success: true,
            data: newWorkout
        })

    }

    export const getWorkouts = async (req, res) => {
        const userId = req.userId;

        const workouts = await getWorkoutsByUser(userId);

         res.status(200).json({
            success: true,
            data: workouts
        });
    }

    export const getWorkout = async (req, res) => {

         const id = Number(req.params.id);
         const userId = req.userId;

        if (!Number.isInteger(id) || id <= 0){
            const err = new Error('Workout id must be a positive whole number');
            err.status = 400;
            throw err;
        }

        const workout = await getWorkoutById(id, userId);
        
        if (!workout) {
            const err = new Error('Workout not found');
            err.status = 404;
            throw err;
        }

        const sets = await getSetsByWorkout(id);
    
        res.status(200).json({
            success: true,
            data: {...workout, sets}
        });
    }

    export const removeWorkout = async (req, res) => {

        const id = Number(req.params.id);
        const userId = req.userId;

        if(!Number.isInteger(id) || id <= 0){

            const err = new Error('Workout id must be a positive whole number');
            err.status = 400;
            throw err;
        }

        const workout = await deleteWorkout(id, userId);

        if(!workout){

            const err = new Error('Workout not found');
            err.status = 404;
            throw err;
        }

        res.status(204).send();
    }

