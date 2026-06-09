export type Category = 'TRANSPORT' | 'ENERGY' | 'DIET' | 'SHOPPING';

export interface User {
  id: string;
  email: string;
  region: string;
  locale: string;
  createdAt: Date;
  deletedAt: Date | null;
}

export interface EmissionLog {
  id: string;
  userId: string;
  category: Category;
  activityKey: string;
  quantity: number;
  co2Kg: number;
  loggedAt: Date;
  notes: string | null;
}

export interface Goal {
  id: string;
  userId: string;
  targetReductionPercent: number; // e.g. 10 for 10%
  startDate: Date;
  endDate: Date;
  status: 'ACTIVE' | 'COMPLETED' | 'FAILED';
  createdAt: Date;
}

export interface InsightCard {
  id: string;
  title: string;
  description: string;
  co2SavingsKg: number;
  category: Category;
  actionKey: string; // reference to recommended action
}

export interface Insight {
  id: string;
  userId: string;
  weeklyChallengeTitle: string;
  weeklyChallengeDesc: string;
  weeklyChallengeCO2Savings: number;
  cards: InsightCard[];
  createdAt: Date;
}

export interface AdoptedAction {
  id: string;
  userId: string;
  actionKey: string;
  adoptedAt: Date;
  completedAt: Date | null;
}
