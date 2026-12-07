import { Router } from "express";
import { getUser, getUsers } from "../controllers/userControllers.js";

const userRoutes = Router();

userRoutes.get('/', getUsers);
userRoutes.get('/:id', getUser);


export default userRoutes;