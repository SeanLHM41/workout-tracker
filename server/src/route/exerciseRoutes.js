import { Router } from "express";
import { getExercises, getExercise, addExercise, getBests, getProgress } from "../controllers/exerciseControllers.js";

const exerciseRoutes = Router();

exerciseRoutes.get('/', getExercises);
exerciseRoutes.get('/personal-bests', getBests); // must come before /:id
exerciseRoutes.get('/:id', getExercise);
exerciseRoutes.get('/:id/progress', getProgress);
exerciseRoutes.post('/', addExercise);

export default exerciseRoutes;