import { prisma } from '../db/db.js';
import { CreateGoalRequest } from '@cw/types';
import { AppError } from '../middleware/errorHandler.js';

export class GoalService {
  static async createGoal(userId: string, data: CreateGoalRequest) {
    // Check if there is already an active goal
    const activeGoal = await prisma.goal.findFirst({
      where: {
        userId,
        status: 'ACTIVE',
      },
    });

    if (activeGoal) {
      throw new AppError('You already have an active carbon reduction goal.', 400, 'ACTIVE_GOAL_EXISTS');
    }

    return await prisma.goal.create({
      data: {
        userId,
        targetReductionPercent: data.targetReductionPercent,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        status: 'ACTIVE',
      },
    });
  }

  static async getGoals(userId: string) {
    return await prisma.goal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getActiveGoal(userId: string) {
    return await prisma.goal.findFirst({
      where: { userId, status: 'ACTIVE' },
    });
  }

  static async getGoalProgress(userId: string, goalId: string) {
    const goal = await prisma.goal.findUnique({
      where: { id: goalId },
    });

    if (!goal) {
      throw new AppError('Goal not found', 404, 'NOT_FOUND');
    }

    // 1. Calculate baseline emissions (average daily emissions over 30 days prior to the goal start)
    const baselineStart = new Date(goal.startDate);
    baselineStart.setDate(baselineStart.getDate() - 30);
    
    const baselineLogs = await prisma.emissionLog.findMany({
      where: {
        userId,
        loggedAt: {
          gte: baselineStart,
          lt: goal.startDate,
        },
      },
    });

    const baselineTotal = baselineLogs.reduce((acc, log) => acc + log.co2Kg, 0);
    // Baseline daily rate. Default to national average (14.5 kg/day) if no logs exist.
    const baselineDailyRate = baselineLogs.length > 0 ? baselineTotal / 30 : 14.5;
    
    // Target daily rate is baseline reduced by target percentage
    const targetDailyRate = baselineDailyRate * (1 - goal.targetReductionPercent / 100);

    // 2. Calculate actual emissions during the goal period
    const now = new Date();
    const queryEndDate = goal.endDate < now ? goal.endDate : now;

    const goalLogs = await prisma.emissionLog.findMany({
      where: {
        userId,
        loggedAt: {
          gte: goal.startDate,
          lte: queryEndDate,
        },
      },
    });

    const actualTotal = goalLogs.reduce((acc, log) => acc + log.co2Kg, 0);
    
    // Compute elapsed days
    const diffTime = Math.abs(queryEndDate.getTime() - goal.startDate.getTime());
    const elapsedDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    
    const actualDailyRate = actualTotal / elapsedDays;

    // Check if goal period is complete and resolve it
    let status = goal.status;
    if (goal.status === 'ACTIVE' && goal.endDate < now) {
      status = actualDailyRate <= targetDailyRate ? 'COMPLETED' : 'FAILED';
      await prisma.goal.update({
        where: { id: goal.id },
        data: { status },
      });
    }

    return {
      goal,
      baselineDailyRate: parseFloat(baselineDailyRate.toFixed(4)),
      targetDailyRate: parseFloat(targetDailyRate.toFixed(4)),
      actualDailyRate: parseFloat(actualDailyRate.toFixed(4)),
      elapsedDays,
      totalDays: Math.ceil(Math.abs(goal.endDate.getTime() - goal.startDate.getTime()) / (1000 * 60 * 60 * 24)),
      percentReductionAchieved: parseFloat(
        (((baselineDailyRate - actualDailyRate) / baselineDailyRate) * 100).toFixed(2)
      ),
      isOnTrack: actualDailyRate <= targetDailyRate,
      status,
    };
  }
}
