import * as tx from '../services/transactions.service.js';
import { asyncHandler } from '../utils/httpError.js';

export const list = asyncHandler(async (req, res) => res.json(await tx.list(req.user, req.valid.query)));
export const getById = asyncHandler(async (req, res) => res.json(await tx.getById(req.user, req.valid.params.id)));
export const create = asyncHandler(async (req, res) => res.status(201).json(await tx.create(req.user, req.valid.body)));
export const update = asyncHandler(async (req, res) =>
  res.json(await tx.update(req.user, req.valid.params.id, req.valid.body)),
);
export const remove = asyncHandler(async (req, res) => {
  await tx.remove(req.user, req.valid.params.id);
  res.status(204).end();
});
