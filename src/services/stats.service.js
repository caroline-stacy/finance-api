import { prisma } from '../config/prisma.js';

export async function summary(userId, { from, to } = {}) {
  const where = { userId, ...((from || to) && { date: { ...(from && { gte: from }), ...(to && { lte: to }) } }) };

  const [byType, byCategory] = await Promise.all([
    prisma.transaction.groupBy({ by: ['type'], where, _sum: { amount: true } }),
    prisma.transaction.groupBy({ by: ['categoryId'], where: { ...where, type: 'EXPENSE' }, _sum: { amount: true } }),
  ]);

  const sum = (t) => Number(byType.find((r) => r.type === t)?._sum.amount ?? 0);
  const income = sum('INCOME');
  const expense = sum('EXPENSE');

  const cats = await prisma.category.findMany({
    where: { id: { in: byCategory.map((r) => r.categoryId) } },
    select: { id: true, name: true },
  });
  const expensesByCategory = byCategory
    .map((r) => ({
      categoryId: r.categoryId,
      category: cats.find((c) => c.id === r.categoryId)?.name,
      total: Number(r._sum.amount),
    }))
    .sort((a, b) => b.total - a.total);

  return { income, expense, balance: income - expense, expensesByCategory };
}
