import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

// Поля пользователя, которые можно отдавать клиенту (passwordHash — никогда)
export const publicUser = { id: true, email: true, name: true, role: true, createdAt: true };

export async function register({ email, name, password }) {
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw new HttpError(409, 'Email is already registered');

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  // role не принимаем от клиента — по умолчанию USER
  return prisma.user.create({ data: { email, name, passwordHash }, select: publicUser });
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user && (await argon2.verify(user.passwordHash, password));
  if (!ok) throw new HttpError(401, 'Invalid email or password'); // одно сообщение на оба случая

  const accessToken = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  const { passwordHash, ...safeUser } = user;
  return { accessToken, user: safeUser };
}

export const getMe = (id) => prisma.user.findUnique({ where: { id }, select: publicUser });
