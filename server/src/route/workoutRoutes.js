import { addWorkout, getWorkouts, getWorkout} from "../controllers/workoutControllers.js";
import { Router } from "express";

const workoutRoutes = Router();

workoutRoutes.post('/', addWorkout);
workoutRoutes.get('/',getWorkouts);
workoutRoutes.get('/:id', getWorkout);


export default workoutRoutes;

