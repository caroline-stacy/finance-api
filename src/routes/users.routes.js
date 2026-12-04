import { Router } from 'express';
import * as c from '../controllers/users.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam, roleSchema } from '../schemas/index.js';

const r = Router();
r.use(requireAuth, requireRole('ADMIN')); // весь раздел только для админа
r.get('/', c.list);
r.patch('/:id/role', validate(idParam, 'params'), validate(roleSchema), c.setRole);
r.delete('/:id', validate(idParam, 'params'), c.remove);
export default r;
