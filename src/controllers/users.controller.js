import * as users from '../services/users.service.js';
import { asyncHandler } from '../utils/httpError.js';

export const list = asyncHandler(async (req, res) => res.json(await users.list()));
export const setRole = asyncHandler(async (req, res) =>
  res.json(await users.setRole(req.user.id, req.valid.params.id, req.valid.body.role)),
);
export const remove = asyncHandler(async (req, res) => {
  await users.remove(req.user.id, req.valid.params.id);
  res.status(204).end();
});
