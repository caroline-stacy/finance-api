// Тестовые данные: админ, обычный пользователь, общие категории, несколько транзакций.
import 'dotenv/config';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const hash = (p) => argon2.hash(p, { type: argon2.argon2id });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: { email: 'admin@example.com', name: 'Admin', role: 'ADMIN', passwordHash: await hash('Admin12345') },
  });
  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: { email: 'user@example.com', name: 'Test User', role: 'USER', passwordHash: await hash('User12345') },
  });

  // Общие категории (userId = null) — только если их ещё нет
  if ((await prisma.category.count({ where: { userId: null } })) === 0) {
    await prisma.category.createMany({
      data: [
        { name: 'Salary', type: 'INCOME' },
        { name: 'Food', type: 'EXPENSE' },
        { name: 'Transport', type: 'EXPENSE' },
        { name: 'Entertainment', type: 'EXPENSE' },
      ],
    });
  }

  if ((await prisma.transaction.count({ where: { userId: user.id } })) === 0) {
    const cats = await prisma.category.findMany({ where: { userId: null } });
    const id = (name) => cats.find((c) => c.name === name).id;
    const month = new Date().toISOString().slice(0, 7);

    await prisma.transaction.createMany({
      data: [
        { amount: 500000, type: 'INCOME', description: 'Monthly salary', categoryId: id('Salary'), userId: user.id },
        { amount: 45000, type: 'EXPENSE', description: 'Groceries', categoryId: id('Food'), userId: user.id },
        { amount: 8000, type: 'EXPENSE', description: 'Bus pass', categoryId: id('Transport'), userId: user.id },
        { amount: 12000, type: 'EXPENSE', description: 'Cinema', categoryId: id('Entertainment'), userId: user.id },
      ],
    });
    await prisma.budget.create({
      data: { limitAmount: 60000, month, categoryId: id('Food'), userId: user.id },
    });
  }

  console.log('Seed done. admin@example.com / Admin12345, user@example.com / User12345 (id:', admin.id, user.id, ')');
}

main().finally(() => prisma.$disconnect());
