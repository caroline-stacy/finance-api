import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';

// Проверяет JWT и кладёт в req.user подтверждённые id и роль (из БД, а не из токена)
export const requireAuth = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Authorization required');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, email: true, role: true },
  });
  if (!user) throw new HttpError(401, 'User no longer exists');

  req.user = user;
  next();
});

// Пропускает только указанные роли, иначе 403
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(new HttpError(401, 'Authorization required'));
  if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Forbidden: insufficient permissions'));
  next();
};
