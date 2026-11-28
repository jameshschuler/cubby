import type { Goal, ProgressEvent } from '@/types/app-data';

export function createGoal(overrides: Partial<Goal> = {}): Goal {
  const now = new Date().toISOString();
  const createdAt = overrides.createdAt ?? now;

  return {
    id: `goal-${now}`,
    name: 'Goal',
    nickname: '',
    origin: '',
    cadence: 'monthly',
    isRecurring: false,
    recurringState: 'month',
    targetAmount: 100,
    autoContributionStartAt: createdAt,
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
