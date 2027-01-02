import { onlineManager } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { getManualEntryDate } from '@/lib/calculations';
import { offlineCopy } from '@/lib/offline-copy';
import type {
  AccountType,
  AppData,
  Goal,
  GoalDisplayFilter,
  IncomeFrequency,
  ProgressEvent,
  ProgressEventSource,
  SavingsTargetMode,
  UserSettings,
  ViewPeriod,
} from '@/types/app-data';

export interface GoalInput {
  name: string;
  institution: string;
  accountType?: AccountType;
  targetAmount: number;
  isRecurring: boolean;
  period: ViewPeriod;
  autoContributionAmount?: number;
  autoContributionDay?: string;
}

export interface ProgressInput {
  goalId: string;
  amount: number;
  view: GoalDisplayFilter;
  anchorDate: Date;
}

// The API's shapes. It counts money in cents and the savings rate in basis points (15% is 1500).
export interface ApiGoal {
  id: string;
  name: string;
  institution: string;
  accountType: AccountType | null;
  targetCents: number;
  isRecurring: boolean;
  period: ViewPeriod;
  autoContributionCents: number | null;
  autoContributionDay: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiProgressEvent {
  id: string;
  goalId: string;
  amountCents: number;
  eventDate: string;
  source: ProgressEventSource;
  createdAt: string;
}

export interface ApiSettings {
  savingsTargetMode: SavingsTargetMode;
  targetRateBps: number;
  yearlyGoalCents: number;
  incomeCents: number;
  incomeFrequency: IncomeFrequency;
  hasCompletedOnboarding: boolean;
  logoTapCount: number;
}

export interface ApiAppData {
  goals: ApiGoal[];
  progressEvents: ApiProgressEvent[];
  settings: ApiSettings;
}

const toCents = (amount: number) => Math.round(amount * 100);
const fromCents = (cents: number) => cents / 100;
const optionalCents = (amount?: number) => (amount === undefined ? undefined : toCents(amount));

function fromApiGoal(goal: ApiGoal): Goal {
  return {
    id: goal.id,
    name: goal.name,
    institution: goal.institution,
    accountType: goal.accountType ?? undefined,
    targetAmount: fromCents(goal.targetCents),
    isRecurring: goal.isRecurring,
    period: goal.period,
    autoContributionAmount:
      goal.autoContributionCents === null ? undefined : fromCents(goal.autoContributionCents),
    autoContributionDay: goal.autoContributionDay ?? undefined,
    endedAt: goal.endedAt ?? undefined,
    createdAt: goal.createdAt,
    updatedAt: goal.updatedAt,
  };
}

function fromApiProgressEvent(event: ApiProgressEvent): ProgressEvent {
  return {
    id: event.id,
    goalId: event.goalId,
    amount: fromCents(event.amountCents),
    eventDate: event.eventDate,
    source: event.source,
    createdAt: event.createdAt,
  };
}

function fromApiSettings(settings: ApiSettings): UserSettings {
  return {
    targetSavingsRate: settings.targetRateBps / 10000,
    savingsTargetMode: settings.savingsTargetMode,
    yearlySavingsGoalAmount: fromCents(settings.yearlyGoalCents),
    incomeAmount: fromCents(settings.incomeCents),
    incomeFrequency: settings.incomeFrequency,
    hasCompletedOnboarding: settings.hasCompletedOnboarding,
    logoTapCount: settings.logoTapCount,
  };
}

function toApiGoal(input: GoalInput) {
  return {
    name: input.name,
    institution: input.institution,
    accountType: input.accountType ?? null,
    targetCents: toCents(input.targetAmount),
    isRecurring: input.isRecurring,
    period: input.period,
    autoContributionCents: optionalCents(input.autoContributionAmount) ?? null,
    autoContributionDay: input.autoContributionDay ?? null,
  };
}

function toApiSettings(settings: Partial<UserSettings>): Partial<ApiSettings> {
  return {
    savingsTargetMode: settings.savingsTargetMode,
    targetRateBps:
      settings.targetSavingsRate === undefined
        ? undefined
        : Math.round(settings.targetSavingsRate * 10000),
    yearlyGoalCents: optionalCents(settings.yearlySavingsGoalAmount),
    incomeCents: optionalCents(settings.incomeAmount),
    incomeFrequency: settings.incomeFrequency,
    hasCompletedOnboarding: settings.hasCompletedOnboarding,
  };
}

const sendJson = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

// The server records scheduled contributions as they come due in the user's time zone, on loads
// and before changes that depend on them.
const timeZoneParam = () =>
  `timeZone=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`;

async function fetchAppData(signal?: AbortSignal): Promise<AppData> {
  const data = await api<ApiAppData>(`/data?${timeZoneParam()}`, { signal });
  return {
    goals: data.goals.map(fromApiGoal),
    progressEvents: data.progressEvents.map(fromApiProgressEvent),
    settings: fromApiSettings(data.settings),
  };
}

// While the device is offline, falls back to the last data the API sent. Online, every failure
// shows, so a broken server or bad config is never hidden behind old data. A cancelled load saves
// nothing, so it can't bring back a copy cleared on log out.
async function load(signal?: AbortSignal): Promise<AppData> {
  try {
    const data = await fetchAppData(signal);
    offlineCopy.save(data).catch(() => {});
    return data;
  } catch (error) {
    const copy = onlineManager.isOnline() ? undefined : await offlineCopy.read();
    if (!copy) {
      throw error;
    }
    return copy;
  }
}

// A change is done once the API accepts it. Callers reload the data afterwards.
async function change(path: string, init: RequestInit): Promise<void> {
  await api(path, init);
}

export const repository = {
  load,
  // Without storage, the app waits for the API instead.
  savedCopy: () => offlineCopy.read().catch(() => undefined),
  addGoal: (input: GoalInput) => change('/goals', sendJson('POST', toApiGoal(input))),
  updateGoal: ({ goalId, input }: { goalId: string; input: GoalInput }) =>
    change(`/goals/${goalId}?${timeZoneParam()}`, sendJson('PUT', toApiGoal(input))),
  deleteGoal: ({
    goalId,
    removeAssociatedData,
  }: {
    goalId: string;
    removeAssociatedData: boolean;
  }) =>
    change(`/goals/${goalId}?keepHistory=${!removeAssociatedData}&${timeZoneParam()}`, {
      method: 'DELETE',
    }),
  endGoal: (goalId: string) => change(`/goals/${goalId}/end?${timeZoneParam()}`, { method: 'PUT' }),
  resumeGoal: (goalId: string) => change(`/goals/${goalId}/end`, { method: 'DELETE' }),
  addProgress: ({ goalId, amount, view, anchorDate }: ProgressInput) =>
    change(
      `/goals/${goalId}/progress`,
      sendJson('POST', {
        amountCents: toCents(amount),
        eventDate: getManualEntryDate(view, anchorDate, new Date()),
      })
    ),
  updateProgress: ({ eventId, amount }: { eventId: string; amount: number }) =>
    change(`/progress/${eventId}`, sendJson('PATCH', { amountCents: toCents(amount) })),
  deleteProgress: (eventId: string) => change(`/progress/${eventId}`, { method: 'DELETE' }),
  updateSettings: (settings: Partial<UserSettings>) =>
    change('/settings', sendJson('PATCH', toApiSettings(settings))),
  registerLogoTap: () => change('/settings/logo-taps', { method: 'POST' }),
  reset: () => change('/data', { method: 'DELETE' }),
  moveGuestData: (anonymousToken: string) =>
    change('/me/merge', sendJson('POST', { anonymousToken })),
};
