import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { assertUsable } from './categories.service.js';

const currentMonth = () => new Date().toISOString().slice(0, 7);

// Бюджеты за месяц + сколько уже потрачено по каждой категории
export async function listWithSpent(userId, month = currentMonth()) {
  const [y, m] = month.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));

  const budgets = await prisma.budget.findMany({
    where: { userId, month },
    include: { category: { select: { id: true, name: true } } },
  });

  const spentRows = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: { userId, type: 'EXPENSE', date: { gte: start, lt: end }, categoryId: { in: budgets.map((b) => b.categoryId) } },
    _sum: { amount: true },
  });
  const spentMap = new Map(spentRows.map((r) => [r.categoryId, Number(r._sum.amount)]));

  return budgets.map((b) => {
    const spent = spentMap.get(b.categoryId) ?? 0;
    const limit = Number(b.limitAmount);
    return { ...b, limitAmount: limit, spent, remaining: limit - spent, exceeded: spent > limit };
  });
}

export async function create(userId, data) {
  const category = await assertUsable(data.categoryId, userId);
  if (category.type !== 'EXPENSE') throw new HttpError(400, 'Budget can be set only for EXPENSE categories');
  // повтор (userId, categoryId, month) -> P2002 -> 409 в errorHandler
  return prisma.budget.create({ data: { ...data, userId }, include: { category: { select: { id: true, name: true } } } });
}
