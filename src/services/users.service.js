import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { publicUser } from './auth.service.js';

export const list = () =>
  prisma.user.findMany({
    select: { ...publicUser, _count: { select: { transactions: true } } },
    orderBy: { id: 'asc' },
  });

export async function setRole(actorId, id, role) {
  if (actorId === id) throw new HttpError(400, 'You cannot change your own role');
  return prisma.user.update({ where: { id }, data: { role }, select: publicUser }); // P2025 -> 404
}

export async function remove(actorId, id) {
  if (actorId === id) throw new HttpError(400, 'You cannot delete your own account');
  const exists = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw new HttpError(404, 'User not found');
  // Порядок важен из-за внешних ключей: сначала зависимые записи
  await prisma.$transaction([
    prisma.budget.deleteMany({ where: { userId: id } }),
    prisma.transaction.deleteMany({ where: { userId: id } }),
    prisma.category.deleteMany({ where: { userId: id } }),
    prisma.user.delete({ where: { id } }),
  ]);
}
