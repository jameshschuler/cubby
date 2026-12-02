import type { AppData, Goal, ProgressEvent, UserSettings } from '@/types/app-data';

export function createGoal(overrides: Partial<Goal> = {}): Goal {
  const now = new Date().toISOString();
  const createdAt = overrides.createdAt ?? now;

  return {
    id: `goal-${now}`,
    name: 'Goal',
    institution: '',
    isRecurring: false,
    period: 'month',
    targetAmount: 100,
    createdAt,
    updatedAt: now,
    ...overrides,
  };
}

export function createProgressEvent(overrides: Partial<ProgressEvent> = {}): ProgressEvent {
  const now = new Date().toISOString();

  return {
    id: `event-${now}`,
    goalId: 'goal-1',
    amount: 50,
    eventDate: now,
    source: 'manual',
    createdAt: now,
    ...overrides,
  };
}

export function createSettings(overrides: Partial<UserSettings> = {}): UserSettings {
  return {
    targetSavingsRate: 0.15,
    savingsTargetMode: 'rate',
    yearlySavingsGoalAmount: 0,
    incomeAmount: 0,
    incomeFrequency: 'monthly',
    hasCompletedOnboarding: false,
    logoTapCount: 0,
    ...overrides,
  };
}

export function createAppData(overrides: Partial<AppData> = {}): AppData {
  return { goals: [], progressEvents: [], settings: createSettings(), ...overrides };
}
