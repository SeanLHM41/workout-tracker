import { addWorkout, getWorkouts, getWorkout, removeWorkout} from "../controllers/workoutControllers.js";
import { Router } from "express";

const workoutRoutes = Router();

workoutRoutes.post('/', addWorkout);
workoutRoutes.get('/',getWorkouts);
workoutRoutes.get('/:id', getWorkout);
workoutRoutes.delete('/:id', removeWorkout);


export default workoutRoutes;

