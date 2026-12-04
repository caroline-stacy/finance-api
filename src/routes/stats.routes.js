import { Router } from 'express';
import * as c from '../controllers/stats.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { statsQuerySchema } from '../schemas/index.js';

const r = Router();
r.get('/summary', requireAuth, validate(statsQuerySchema, 'query'), c.summary);
export default r;
