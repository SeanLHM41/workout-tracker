    import { createWorkout, getWorkoutsByUser, getWorkoutById, getSetsByWorkout, deleteWorkout, updateWorkout} from "../models/workoutModel.js";

    const badRequest = (message) => {
        const err = new Error(message);
        err.status = 400;
        return err;
    };

    // Name: required, text, not blank, 50 characters max
    const validateName = (name) => {
        if (typeof name !== 'string' || name.trim() === '') {
            throw badRequest('Workout name is required');
        }
        const trimmed = name.trim();
        if (trimmed.length > 50) {
            throw badRequest('Workout name must be 50 characters or fewer');
        }
        return trimmed;
    };

    // Note: optional, 500 characters max. Blank becomes null.
    const validateNote = (note) => {
        if (note === undefined || note === null) {
            return null;
        }
        if (typeof note !== 'string') {
            throw badRequest('Note must be text');
        }
        const trimmed = note.trim();
        if (trimmed.length > 500) {
            throw badRequest('Note must be 500 characters or fewer');
        }
        return trimmed === '' ? null : trimmed;
    };

    // Date: optional 'YYYY-MM-DD'. The app sends the user's own date, because
    // the server's clock can be in another timezone.
    const validateDate = (date) => {
        if (date === undefined || date === null) {
            return null;
        }
        const parsed = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
        if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
            throw badRequest('workout_date must be a real date like 2026-12-25');
        }
        return date;
    };

    export const addWorkout = async (req, res) => {
        const {name, workout_date, note} = req.body ?? {};

        const userId = req.userId;

        const validName = validateName(name);
        const validNote = validateNote(note);

        const newWorkout = await createWorkout(userId, validName, validateDate(workout_date), validNote);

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

    // Send only what you want to change: name, note, and/or finished: true
    export const editWorkout = async (req, res) => {
        const id = Number(req.params.id);
        const { name, note, finished } = req.body ?? {};

        if (!Number.isInteger(id) || id <= 0) {
            throw badRequest('Workout id must be a positive whole number');
        }
        if (name === undefined && note === undefined && finished === undefined) {
            throw badRequest('Send at least one of: name, note, finished');
        }
        if (finished !== undefined && finished !== true) {
            throw badRequest('finished can only be true');
        }

        const workout = await updateWorkout(id, req.userId, {
            name: name === undefined ? undefined : validateName(name),
            note: note === undefined ? undefined : validateNote(note),
            finished
        });

        if (!workout) {
            const err = new Error('Workout not found');
            err.status = 404;
            throw err;
        }

        res.status(200).json({
            success: true,
            data: workout
        });
    }
