import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { assertUsable } from './categories.service.js';

// Связанные данные: категория вместе с транзакцией
const withCategory = { category: { select: { id: true, name: true, type: true } } };

export async function list(user, q) {
  // user видит только свои; admin может указать ?userId=
  const ownerId = user.role === 'ADMIN' && q.userId ? q.userId : user.id;
  const where = {
    userId: ownerId,
    ...(q.type && { type: q.type }),
    ...(q.categoryId && { categoryId: q.categoryId }),
    ...((q.from || q.to) && { date: { ...(q.from && { gte: q.from }), ...(q.to && { lte: q.to }) } }),
  };
  const [data, total] = await prisma.$transaction([
    prisma.transaction.findMany({
      where,
      include: withCategory,
      orderBy: { date: 'desc' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
    prisma.transaction.count({ where }),
  ]);
  return { data, meta: { page: q.page, limit: q.limit, total } };
}

export async function getById(user, id) {
  const tx = await prisma.transaction.findUnique({ where: { id }, include: withCategory });
  // Чужая запись для обычного пользователя выглядит как несуществующая (404)
  if (!tx || (user.role !== 'ADMIN' && tx.userId !== user.id)) throw new HttpError(404, 'Transaction not found');
  return tx;
}

export async function create(user, data) {
  await assertUsable(data.categoryId, user.id, data.type);
  // userId берём ТОЛЬКО из подтверждённого токена
  return prisma.transaction.create({ data: { ...data, userId: user.id }, include: withCategory });
}

export async function update(user, id, data) {
  const existing = await getById(user, id);
  const categoryId = data.categoryId ?? existing.categoryId;
  const type = data.type ?? existing.type;
  await assertUsable(categoryId, existing.userId, type);
  return prisma.transaction.update({ where: { id }, data, include: withCategory });
}

export async function remove(user, id) {
  await getById(user, id); // проверка существования и прав
  await prisma.transaction.delete({ where: { id } });
}
