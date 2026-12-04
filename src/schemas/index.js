import { z } from 'zod';

const txType = z.enum(['INCOME', 'EXPENSE']);
const monthStr = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Expected format YYYY-MM');

export const idParam = z.object({ id: z.coerce.number().int().positive() });

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().min(1).max(100),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const txCreateSchema = z.object({
  amount: z.coerce.number().positive().max(9_999_999_999),
  type: txType,
  description: z.string().trim().max(255).optional(),
  date: z.coerce.date().optional(),
  categoryId: z.coerce.number().int().positive(),
});

export const txUpdateSchema = txCreateSchema
  .partial()
  .refine((o) => Object.keys(o).length > 0, { message: 'At least one field is required' });

export const txQuerySchema = z.object({
  type: txType.optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  userId: z.coerce.number().int().positive().optional(), // учитывается только для admin
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1).max(50),
  type: txType,
});

export const categoryUpdateSchema = z.object({ name: z.string().trim().min(1).max(50) });

export const budgetCreateSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  limitAmount: z.coerce.number().positive().max(9_999_999_999),
  month: monthStr,
});

export const budgetQuerySchema = z.object({ month: monthStr.optional() });

export const statsQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const roleSchema = z.object({ role: z.enum(['USER', 'ADMIN']) });
