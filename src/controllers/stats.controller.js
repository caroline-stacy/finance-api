import * as stats from '../services/stats.service.js';
import { asyncHandler } from '../utils/httpError.js';

export const summary = asyncHandler(async (req, res) => res.json(await stats.summary(req.user.id, req.valid.query)));
