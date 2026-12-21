import { Router } from 'express';
import { removeSet } from '../controllers/setControllers.js';

const setRouter = Router();

setRouter.delete('/:id', removeSet);

export default setRouter;