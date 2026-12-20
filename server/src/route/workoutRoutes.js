import { addWorkout, getWorkouts, getWorkout, removeWorkout} from "../controllers/workoutControllers.js";
import { addSet } from "../controllers/setControllers.js";
import { Router } from "express";

const workoutRoutes = Router();

workoutRoutes.post('/', addWorkout);
workoutRoutes.get('/',getWorkouts);
workoutRoutes.get('/:id', getWorkout);
workoutRoutes.post('/:id/sets', addSet);
workoutRoutes.delete('/:id', removeWorkout);


export default workoutRoutes;

