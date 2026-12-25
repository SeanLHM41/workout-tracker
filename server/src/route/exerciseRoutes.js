import { Router } from "express";
import { getExercises, getExercise, addExercise, editExercise, removeExercise, getBests, getProgress } from "../controllers/exerciseControllers.js";

const exerciseRoutes = Router();

exerciseRoutes.get('/', getExercises);
exerciseRoutes.get('/personal-bests', getBests); // must come before /:id
exerciseRoutes.get('/:id', getExercise);
exerciseRoutes.get('/:id/progress', getProgress);
exerciseRoutes.post('/', addExercise);
exerciseRoutes.patch('/:id', editExercise);
exerciseRoutes.delete('/:id', removeExercise);

export default exerciseRoutes;