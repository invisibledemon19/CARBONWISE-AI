import { prisma } from '../db/db.js';
import { EMISSION_FACTORS } from '../constants/emissionFactors.js';
import { CreateLogRequest, Category, DashboardSummaryResponse, DashboardTrendResponse, DashboardCompareResponse } from '@cw/types';
import { AppError } from '../middleware/errorHandler.js';

// Pure function to compute CO2 equivalent in kg
export function computeCO2Kg(category: Category, activityKey: string, quantity: number): number {
  const catFactors = EMISSION_FACTORS[category];
  if (!catFactors) return 0;
  const definition = catFactors[activityKey];
  if (!definition) return 0;
  // Calculate and round to 4 decimal places
  return parseFloat((definition.factor * quantity).toFixed(4));
}

export class EmissionService {
  static async createLog(userId: string, data: CreateLogRequest) {
    const co2Kg = computeCO2Kg(data.category, data.activityKey, data.quantity);
    
    return await prisma.emissionLog.create({
      data: {
        userId,
        category: data.category,
        activityKey: data.activityKey,
        quantity: data.quantity,
        co2Kg,
        notes: data.notes || null,
        loggedAt: data.loggedAt ? new Date(data.loggedAt) : new Date(),
      },
    });
  }

  static async deleteLog(logId: string) {
    return await prisma.emissionLog.delete({
      where: { id: logId },
    });
  }

  static async getLogs(userId: string, filters: { category?: Category; from?: string; to?: string }) {
    const whereClause: any = { userId };

    if (filters.category) {
      whereClause.category = filters.category;
    }

    if (filters.from || filters.to) {
      whereClause.loggedAt = {};
      if (filters.from) {
        whereClause.loggedAt.gte = new Date(filters.from);
      }
      if (filters.to) {
        whereClause.loggedAt.lte = new Date(filters.to);
      }
    }

    return await prisma.emissionLog.findMany({
      where: whereClause,
      orderBy: { loggedAt: 'desc' },
    });
  }

  static async getDashboardSummary(userId: string, from?: string, to?: string): Promise<DashboardSummaryResponse> {
    const startDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default last 30 days
    const endDate = to ? new Date(to) : new Date();

    const logs = await prisma.emissionLog.findMany({
      where: {
        userId,
        loggedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const byCategory: Record<Category, number> = {
      TRANSPORT: 0,
      ENERGY: 0,
      DIET: 0,
      SHOPPING: 0,
    };

    let totalCO2Kg = 0;

    for (const log of logs) {
      const cat = log.category as Category;
      byCategory[cat] = parseFloat((byCategory[cat] + log.co2Kg).toFixed(4));
      totalCO2Kg += log.co2Kg;
    }

    return {
      totals: {
        totalCO2Kg: parseFloat(totalCO2Kg.toFixed(4)),
        byCategory,
      },
      period: {
        from: startDate.toISOString(),
        to: endDate.toISOString(),
      },
    };
  }

  static async getDashboardTrend(userId: string, days: number = 7): Promise<DashboardTrendResponse> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    const logs = await prisma.emissionLog.findMany({
      where: {
        userId,
        loggedAt: {
          gte: startDate,
        },
      },
      orderBy: { loggedAt: 'asc' },
    });

    // Populate chart dates
    const trendMap = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const dateKey = d.toISOString().split('T')[0]!;
      trendMap.set(dateKey, 0);
    }

    for (const log of logs) {
      const dateKey = log.loggedAt.toISOString().split('T')[0]!;
      if (trendMap.has(dateKey)) {
        const currentVal = trendMap.get(dateKey) || 0;
        trendMap.set(dateKey, parseFloat((currentVal + log.co2Kg).toFixed(4)));
      }
    }

    const trend = Array.from(trendMap.entries()).map(([date, co2Kg]) => ({
      date,
      co2Kg,
    }));

    return { trend };
  }

  static async getDashboardCompare(userId: string): Promise<DashboardCompareResponse> {
    // We calculate user average daily emissions over the last 30 days
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const summary = await this.getDashboardSummary(userId, startDate.toISOString(), new Date().toISOString());
    const totalCO2Kg = summary.totals.totalCO2Kg;
    
    // Average daily user footprint
    const userTotalKg = parseFloat((totalCO2Kg / 30).toFixed(4));
    
    // National average per person: 14.5 kg CO2e/day (~5.3 tons/year)
    const nationalAvgKg = 14.5;
    // Global average per person: 11.0 kg CO2e/day (~4.0 tons/year)
    const globalAvgKg = 11.0;
    
    const percentDiffNational = parseFloat(
      (((userTotalKg - nationalAvgKg) / nationalAvgKg) * 100).toFixed(2)
    );

    return {
      userTotalKg,
      nationalAvgKg,
      globalAvgKg,
      percentDiffNational,
    };
  }
}
