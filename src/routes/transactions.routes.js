import { Router } from 'express';
import * as c from '../controllers/transactions.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam, txCreateSchema, txUpdateSchema, txQuerySchema } from '../schemas/index.js';

const r = Router();
r.use(requireAuth);
r.get('/', validate(txQuerySchema, 'query'), c.list);
r.get('/:id', validate(idParam, 'params'), c.getById);
r.post('/', validate(txCreateSchema), c.create);
r.patch('/:id', validate(idParam, 'params'), validate(txUpdateSchema), c.update);
r.delete('/:id', validate(idParam, 'params'), c.remove);
export default r;
