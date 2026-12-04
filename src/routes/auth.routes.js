import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { registerSchema, loginSchema } from '../schemas/index.js';

const r = Router();
r.post('/register', validate(registerSchema), c.register);
r.post('/login', validate(loginSchema), c.login);
r.get('/me', requireAuth, c.me);
export default r;
