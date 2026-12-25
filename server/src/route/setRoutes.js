import { Router } from 'express';
import { removeSet, editSet } from '../controllers/setControllers.js';

const setRouter = Router();

setRouter.put('/:id', editSet);
setRouter.delete('/:id', removeSet);

export default setRouter;