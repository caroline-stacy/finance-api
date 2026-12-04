import { Router } from 'express';
import * as c from '../controllers/categories.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam, categoryCreateSchema, categoryUpdateSchema } from '../schemas/index.js';

const r = Router();
r.use(requireAuth);
r.get('/', c.list);
r.post('/', validate(categoryCreateSchema), c.create);
r.post('/shared', requireRole('ADMIN'), validate(categoryCreateSchema), c.createShared);
r.patch('/:id', validate(idParam, 'params'), validate(categoryUpdateSchema), c.update);
r.delete('/:id', validate(idParam, 'params'), c.remove);
export default r;
