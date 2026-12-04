import * as categories from '../services/categories.service.js';
import { asyncHandler } from '../utils/httpError.js';

export const list = asyncHandler(async (req, res) => res.json(await categories.list(req.user.id)));
export const create = asyncHandler(async (req, res) =>
  res.status(201).json(await categories.create(req.user.id, req.valid.body)),
);
export const update = asyncHandler(async (req, res) =>
  res.json(await categories.update(req.user, req.valid.params.id, req.valid.body)),
);
export const remove = asyncHandler(async (req, res) => {
  await categories.remove(req.user, req.valid.params.id);
  res.status(204).end();
});
export const createShared = asyncHandler(async (req, res) =>
  res.status(201).json(await categories.createShared(req.valid.body)),
);
