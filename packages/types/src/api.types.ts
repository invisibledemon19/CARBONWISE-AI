import { Category, EmissionLog, Goal, Insight, User } from './domain.types.js';

// Auth DTOs
export interface RegisterRequest {
  email: string;
  passwordHash?: string; // or plain password depending on where validation occurs
  password?: string;
  region: string; // ISO 3166-1 alpha-2
  locale?: string;
}

export interface LoginRequest {
  email: string;
  password?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    region: string;
    locale: string;
  };
}

// Log DTOs
export interface CreateLogRequest {
  category: Category;
  activityKey: string;
  quantity: number;
  notes?: string;
  loggedAt?: string; // ISO string
}

// Dashboard DTOs
export interface DashboardSummaryResponse {
  totals: {
    totalCO2Kg: number;
    byCategory: Record<Category, number>;
  };
  period: {
    from: string;
    to: string;
  };
}

export interface DashboardTrendResponse {
  trend: Array<{
    date: string; // YYYY-MM-DD
    co2Kg: number;
  }>;
}

export interface DashboardCompareResponse {
  userTotalKg: number;
  nationalAvgKg: number;
  globalAvgKg: number;
  percentDiffNational: number;
}

// Goals DTOs
export interface CreateGoalRequest {
  targetReductionPercent: number;
  startDate: string;
  endDate: string;
}

// Chat DTOs
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatRequest {
  message: string;
  history?: ChatMessage[];
}

// Reports DTOs
export interface MonthlyReportResponse {
  month: string; // YYYY-MM
  summary: {
    totalCO2Kg: number;
    byCategory: Record<Category, number>;
    logsCount: number;
  };
}
