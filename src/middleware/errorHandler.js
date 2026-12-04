import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { HttpError } from '../utils/httpError.js';

export const notFound = (req, res, next) => next(new HttpError(404, `Route ${req.method} ${req.originalUrl} not found`));

export const errorHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.details && { details: err.details }) });
  }
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Resource already exists (unique constraint)' });
    if (err.code === 'P2025') return res.status(404).json({ error: 'Resource not found' });
  }
  console.error(err); // подробности только в логе сервера, клиенту — общее сообщение
  res.status(500).json({ error: 'Internal server error' });
};
