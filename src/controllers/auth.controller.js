import * as auth from '../services/auth.service.js';
import { asyncHandler } from '../utils/httpError.js';

export const register = asyncHandler(async (req, res) => {
  res.status(201).json(await auth.register(req.valid.body));
});

export const login = asyncHandler(async (req, res) => {
  res.status(200).json(await auth.login(req.valid.body));
});

export const me = asyncHandler(async (req, res) => {
  res.json(await auth.getMe(req.user.id));
});
