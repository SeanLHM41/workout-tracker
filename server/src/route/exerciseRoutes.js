import { Router } from "express";
import { getExercises, getExercise } from "../controllers/exerciseControllers.js";

const exerciseRoutes = Router();

exerciseRoutes.get('/', getExercises);
exerciseRoutes.get('/:id', getExercise);


export default exerciseRoutes;