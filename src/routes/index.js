import { Router } from 'express';
import auth from './auth.routes.js';
import transactions from './transactions.routes.js';
import categories from './categories.routes.js';
import budgets from './budgets.routes.js';
import stats from './stats.routes.js';
import users from './users.routes.js';

const r = Router();
r.use('/auth', auth);
r.use('/transactions', transactions);
r.use('/categories', categories);
r.use('/budgets', budgets);
r.use('/stats', stats);
r.use('/users', users);
export default r;
