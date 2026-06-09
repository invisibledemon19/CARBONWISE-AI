import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const email = 'demo@carbonwise.com';
  const password = 'password123';
  
  // Idempotency: Remove existing demo user
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });
  
  if (existingUser) {
    console.log('Cleaning up existing demo user...');
    await prisma.emissionLog.deleteMany({ where: { userId: existingUser.id } });
    await prisma.goal.deleteMany({ where: { userId: existingUser.id } });
    await prisma.insight.deleteMany({ where: { userId: existingUser.id } });
    await prisma.adoptedAction.deleteMany({ where: { userId: existingUser.id } });
    await prisma.user.delete({ where: { id: existingUser.id } });
  }

  console.log('Hashing password...');
  const passwordHash = await bcrypt.hash(password, 12);

  console.log('Creating demo user...');
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      region: 'US',
      locale: 'en',
    },
  });

  console.log(`Demo user created: ${user.email} (ID: ${user.id})`);

  // Seeding 7 days of logs to populate the charts
  console.log('Seeding emission logs...');
  const now = new Date();
  
  const logsData = [
    {
      category: 'TRANSPORT',
      activityKey: 'car_petrol',
      quantity: 50.0,
      co2Kg: 8.5, // 50 * 0.17
      loggedAt: new Date(new Date().setDate(now.getDate() - 6)),
      notes: 'Weekly car commute to work',
    },
    {
      category: 'DIET',
      activityKey: 'beef_heavy',
      quantity: 2.0,
      co2Kg: 6.24, // 2 * 3.12
      loggedAt: new Date(new Date().setDate(now.getDate() - 5)),
      notes: 'Beef steak dinners with friends',
    },
    {
      category: 'ENERGY',
      activityKey: 'electricity',
      quantity: 15.0,
      co2Kg: 6.0, // 15 * 0.40
      loggedAt: new Date(new Date().setDate(now.getDate() - 4)),
      notes: 'High AC usage during heatwave',
    },
    {
      category: 'TRANSPORT',
      activityKey: 'bus',
      quantity: 20.0,
      co2Kg: 1.6, // 20 * 0.08
      loggedAt: new Date(new Date().setDate(now.getDate() - 3)),
      notes: 'Commuted by public transit bus',
    },
    {
      category: 'DIET',
      activityKey: 'vegan',
      quantity: 3.0,
      co2Kg: 1.53, // 3 * 0.51
      loggedAt: new Date(new Date().setDate(now.getDate() - 2)),
      notes: 'Fully plant-based diet day',
    },
    {
      category: 'SHOPPING',
      activityKey: 'clothing',
      quantity: 80.0,
      co2Kg: 33.6, // 80 * 0.42
      loggedAt: new Date(new Date().setDate(now.getDate() - 1)),
      notes: 'Bought new jacket and jeans',
    },
    {
      category: 'TRANSPORT',
      activityKey: 'car_electric',
      quantity: 40.0,
      co2Kg: 2.0, // 40 * 0.05
      loggedAt: now,
      notes: 'Borrowed electric vehicle for grocery trips',
    },
  ];

  for (const log of logsData) {
    await prisma.emissionLog.create({
      data: {
        userId: user.id,
        category: log.category,
        activityKey: log.activityKey,
        quantity: log.quantity,
        co2Kg: log.co2Kg,
        loggedAt: log.loggedAt,
        notes: log.notes,
      },
    });
  }

  // Seed active goal
  console.log('Seeding active reduction goal...');
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 10); // started 10 days ago
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 20); // ends in 20 days (30 days total)

  await prisma.goal.create({
    data: {
      userId: user.id,
      targetReductionPercent: 15.0, // 15% reduction goal
      startDate,
      endDate,
      status: 'ACTIVE',
    },
  });

  // Seed initial recommendations/insights card
  console.log('Seeding demo insights...');
  const cards = [
    {
      id: 'card_demo_1',
      title: 'Transition your Commute',
      description: 'Your transport emissions represent 12.1 kg of emissions. Taking the train reduces footprint by up to 75% compared to gasoline cars.',
      co2SavingsKg: 9.0,
      category: 'TRANSPORT',
      actionKey: 'switch_to_train',
    },
    {
      id: 'card_demo_2',
      title: 'Power-down idle appliances',
      description: 'Smart power strips eliminate vampire loads on household equipment, saving up to 5 kg CO2e monthly.',
      co2SavingsKg: 5.0,
      category: 'ENERGY',
      actionKey: 'smart_power_strips',
    },
  ];

  await prisma.insight.create({
    data: {
      userId: user.id,
      weeklyChallengeTitle: 'Commute Wisely Challenge',
      weeklyChallengeDesc: 'Try to commute via bicycle or public transport at least twice this week.',
      weeklyChallengeCO2Savings: 14.0,
      cards: JSON.stringify(cards),
    },
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
