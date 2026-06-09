import { z } from 'zod';

export const RegisterSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(8, { message: 'Password must be at least 8 characters long' }),
  region: z.string().length(2, { message: 'Region must be a 2-character ISO code' }),
  locale: z.string().optional().default('en'),
});

export const LoginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

export const EmissionLogSchema = z.object({
  category: z.enum(['TRANSPORT', 'ENERGY', 'DIET', 'SHOPPING'], {
    errorMap: () => ({ message: 'Category must be TRANSPORT, ENERGY, DIET, or SHOPPING' }),
  }),
  activityKey: z.string().min(1, { message: 'Activity key is required' }),
  quantity: z.number().positive({ message: 'Quantity must be a positive number' }),
  notes: z.string().max(255, { message: 'Notes must be less than 255 characters' }).optional(),
  loggedAt: z.string().datetime({ message: 'Logged date must be a valid ISO 8601 string' }).optional(),
});

export const GoalSchema = z.object({
  targetReductionPercent: z.number().min(1).max(100, { message: 'Target reduction must be between 1% and 100%' }),
  startDate: z.string().datetime({ message: 'Start date must be a valid ISO 8601 string' }),
  endDate: z.string().datetime({ message: 'End date must be a valid ISO 8601 string' }),
});
