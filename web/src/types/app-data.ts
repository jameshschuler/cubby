export type AccountType =
  | 'hysa'
  | 'individual brokerage'
  | 'roth ira'
  | '401k'
  | '529'
  | 'traditional ira'
  | 'utma'
  | 'hsa'
  | 'fidelity cash management'
  | 'crypto'
  | 'other';

export type ViewPeriod = 'week' | 'month' | 'year';

export type GoalDisplayFilter = ViewPeriod | 'one-time';

export type IncomeFrequency = 'monthly' | 'yearly';

export type SavingsTargetMode = 'rate' | 'yearly-goal';

export type ProgressEventSource = 'manual' | 'automatic';

export interface Goal {
  id: string;
  name: string;
  institution: string;
  accountType?: AccountType;
  isRecurring: boolean;
  period: ViewPeriod;
  targetAmount: number;
  autoContributionAmount?: number;
  autoContributionDay?: string;
  endedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProgressEvent {
  id: string;
  goalId: string;
  amount: number;
  eventDate: string;
  source: ProgressEventSource;
  createdAt: string;
}

export interface UserSettings {
  targetSavingsRate: number;
  savingsTargetMode: SavingsTargetMode;
  yearlySavingsGoalAmount: number;
  incomeAmount: number;
  incomeFrequency: IncomeFrequency;
  hasCompletedOnboarding: boolean;
  logoTapCount: number;
}

export interface AppData {
  goals: Goal[];
  progressEvents: ProgressEvent[];
  settings: UserSettings;
}
