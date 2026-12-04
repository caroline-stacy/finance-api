import { Router } from 'express';
import * as c from '../controllers/budgets.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { budgetCreateSchema, budgetQuerySchema } from '../schemas/index.js';

const r = Router();
r.use(requireAuth);
r.get('/', validate(budgetQuerySchema, 'query'), c.list);
r.post('/', validate(budgetCreateSchema), c.create);
export default r;
