import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

// Свои + общие (userId = null)
export const list = (userId) =>
  prisma.category.findMany({
    where: { OR: [{ userId }, { userId: null }] },
    orderBy: [{ type: 'asc' }, { name: 'asc' }],
  });

// Нельзя создавать дубликат (то же имя и тип среди доступных владельцу категорий)
async function assertUnique(name, type, ownerId, excludeId) {
  const dup = await prisma.category.findFirst({
    where: {
      name: { equals: name, mode: 'insensitive' },
      type,
      ...(excludeId && { id: { not: excludeId } }),
      OR: ownerId === null ? [{ userId: null }] : [{ userId: ownerId }, { userId: null }],
    },
  });
  if (dup) throw new HttpError(409, 'Category with this name and type already exists');
}

export async function create(userId, data) {
  await assertUnique(data.name, data.type, userId);
  return prisma.category.create({ data: { ...data, userId } });
}

// Общая категория (только admin, проверка роли — в роутере)
export async function createShared(data) {
  await assertUnique(data.name, data.type, null);
  return prisma.category.create({ data: { ...data, userId: null } });
}

// Свою категорию меняет её владелец; общую — только admin; чужая выглядит как несуществующая
async function getEditable(user, id) {
  const cat = await prisma.category.findUnique({ where: { id } });
  if (!cat) throw new HttpError(404, 'Category not found');
  if (cat.userId === null) {
    if (user.role !== 'ADMIN') throw new HttpError(403, 'Only admin can modify shared categories');
  } else if (cat.userId !== user.id) {
    throw new HttpError(404, 'Category not found');
  }
  return cat;
}

export async function update(user, id, { name }) {
  const cat = await getEditable(user, id);
  await assertUnique(name, cat.type, cat.userId, id);
  return prisma.category.update({ where: { id }, data: { name } });
}

export async function remove(user, id) {
  await getEditable(user, id);
  const used = (await prisma.transaction.count({ where: { categoryId: id } })) + (await prisma.budget.count({ where: { categoryId: id } }));
  if (used > 0) throw new HttpError(409, 'Category is in use by transactions or budgets');
  await prisma.category.delete({ where: { id } });
}

// Категория должна быть доступна владельцу (своя или общая) и, если задан type, совпадать по типу
export async function assertUsable(categoryId, ownerId, type) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, OR: [{ userId: ownerId }, { userId: null }] },
  });
  if (!category) throw new HttpError(404, 'Category not found');
  if (type && category.type !== type) throw new HttpError(400, 'Transaction type does not match category type');
  return category;
}
