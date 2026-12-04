import * as budgets from '../services/budgets.service.js';
import { asyncHandler } from '../utils/httpError.js';

export const list = asyncHandler(async (req, res) =>
  res.json(await budgets.listWithSpent(req.user.id, req.valid.query.month)),
);
export const create = asyncHandler(async (req, res) =>
  res.status(201).json(await budgets.create(req.user.id, req.valid.body)),
);
