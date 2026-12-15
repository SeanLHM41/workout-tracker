import { Router } from "express";
import { getExercises, getExercise, addExercise, } from "../controllers/exerciseControllers.js";

const exerciseRoutes = Router();

exerciseRoutes.get('/', getExercises);
exerciseRoutes.get('/:id', getExercise);
exerciseRoutes.post('/', addExercise);

export default exerciseRoutes;