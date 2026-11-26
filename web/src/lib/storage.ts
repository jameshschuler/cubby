import { createStore, del, get, set } from 'idb-keyval';

import type { AppData, Goal, ProgressEvent } from '@/types/app-data';

const DATA_KEY = 'app-data.v1';

export const defaultData: AppData = {
  goals: [],
  progressEvents: [],
  settings: {
    defaultView: 'month',
    targetSavingsRate: 0.15,
    savingsTargetMode: 'rate',
    yearlySavingsGoalAmount: 0,
    incomeAmount: 0,
    incomeFrequency: 'monthly',
    hasCompletedOnboarding: false,
    logoTapCount: 0,
  },
};

export interface AppDataStorage {
  load: () => Promise<AppData>;
  save: (data: AppData) => Promise<void>;
  clear: () => Promise<void>;
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizeAppData(parsed: Partial<AppData>): AppData {
  return {
    goals: (parsed.goals ?? []).map((goal) => normalizeGoal(goal)),
    progressEvents: (parsed.progressEvents ?? []).map((event) => normalizeProgressEvent(event)),
    settings: {
      defaultView: parsed.settings?.defaultView ?? 'month',
      targetSavingsRate: parsed.settings?.targetSavingsRate ?? 0.15,
      savingsTargetMode:
        parsed.settings?.savingsTargetMode === 'yearly-goal' ? 'yearly-goal' : 'rate',
      yearlySavingsGoalAmount: parsed.settings?.yearlySavingsGoalAmount ?? 0,
      incomeAmount: parsed.settings?.incomeAmount ?? 0,
      incomeFrequency: parsed.settings?.incomeFrequency ?? 'monthly',
      hasCompletedOnboarding: parsed.settings?.hasCompletedOnboarding ?? false,
      logoTapCount: parsed.settings?.logoTapCount ?? 0,
    },
  };
}

function normalizeGoal(goal: Partial<Goal>): Goal {
  const createdAt = isValidDate(goal.createdAt) ? goal.createdAt : new Date().toISOString();

  return {
    id: goal.id ?? crypto.randomUUID(),
    name: goal.name ?? '',
    nickname: goal.nickname ?? '',
    origin: goal.origin ?? '',
    category: goal.category,
    accountType: goal.accountType,
    cadence: goal.cadence ?? 'monthly',
    isRecurring: goal.isRecurring ?? false,
    recurringState: goal.recurringState ?? 'month',
    targetAmount: goal.targetAmount ?? 0,
    autoContributionAmount:
      typeof goal.autoContributionAmount === 'number' && goal.autoContributionAmount > 0
        ? goal.autoContributionAmount
        : undefined,
    autoContributionAnchor: goal.autoContributionAnchor?.trim() || undefined,
    // An unreadable start date would silently stop automatic contributions, so fall back.
    autoContributionStartAt: isValidDate(goal.autoContributionStartAt)
      ? goal.autoContributionStartAt
      : createdAt,
    createdAt,
    updatedAt: isValidDate(goal.updatedAt) ? goal.updatedAt : createdAt,
  };
}

function normalizeProgressEvent(event: Partial<ProgressEvent>): ProgressEvent {
  const eventDate = isValidDate(event.eventDate) ? event.eventDate : new Date().toISOString();

  return {
    id: event.id ?? crypto.randomUUID(),
    goalId: event.goalId ?? '',
    amount: typeof event.amount === 'number' ? event.amount : 0,
    eventDate,
    note: event.note,
    source: event.source === 'automatic' ? 'automatic' : 'manual',
    createdAt: isValidDate(event.createdAt) ? event.createdAt : eventDate,
  };
}

export function createAppDataStorage(dbName = 'cubby'): AppDataStorage {
  const store = createStore(dbName, 'app-data');

  return {
    load: async () => {
      const stored: unknown = await get(DATA_KEY, store);
      if (stored === undefined) {
        return defaultData;
      }

      if (!isRecord(stored)) {
        throw new Error('Saved app data is unreadable');
      }

      return normalizeAppData(stored as Partial<AppData>);
    },
    save: (data) => set(DATA_KEY, data, store),
    clear: () => del(DATA_KEY, store),
  };
}
