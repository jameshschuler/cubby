import { parseAutoContributionAnchor } from '@/lib/automatic-contributions';
import { getEntryDateForView, isInView } from '@/lib/calculations';
import {
  getCadenceForRecurringState,
  sanitizeAutoContributionAmount,
  sanitizeAutoContributionAnchor,
} from '@/lib/goal-input';
import type {
  AccountType,
  AppData,
  Goal,
  GoalCategory,
  GoalDisplayFilter,
  ProgressEvent,
  RecurringState,
} from '@/types/app-data';

export interface GoalInput {
  name: string;
  nickname: string;
  origin: string;
  category?: GoalCategory;
  accountType?: AccountType;
  targetAmount: number;
  autoContributionAmount?: number;
  autoContributionAnchor?: string;
  isRecurring: boolean;
  recurringState: RecurringState;
}

export interface ProgressInput {
  goalId: string;
  amount: number;
  view: GoalDisplayFilter;
  anchorDate: Date;
}

function createManualProgressEvent(
  goalId: string,
  amount: number,
  eventDate: string,
  now: Date
): ProgressEvent {
  return {
    id: crypto.randomUUID(),
    goalId,
    amount,
    eventDate,
    source: 'manual',
    createdAt: now.toISOString(),
  };
}

function getManualEntryDate(view: GoalDisplayFilter, anchorDate: Date, now: Date) {
  return view === 'one-time' ? now.toISOString() : getEntryDateForView(view, anchorDate);
}

function hasContributionScheduleChanged(goal: Goal, next: Goal) {
  return (
    goal.isRecurring !== next.isRecurring ||
    goal.recurringState !== next.recurringState ||
    goal.autoContributionAmount !== next.autoContributionAmount ||
    // A missing anchor means the default for the frequency, so compare the effective values.
    parseAutoContributionAnchor(goal.recurringState, goal.autoContributionAnchor)
      .normalizedValue !==
      parseAutoContributionAnchor(next.recurringState, next.autoContributionAnchor).normalizedValue
  );
}

function applyGoalInput(input: GoalInput) {
  return {
    name: input.name.trim(),
    nickname: input.nickname.trim(),
    origin: input.origin.trim(),
    category: input.category,
    accountType: input.accountType,
    cadence: input.isRecurring ? getCadenceForRecurringState(input.recurringState) : 'monthly',
    isRecurring: input.isRecurring,
    recurringState: input.recurringState,
    targetAmount: input.targetAmount,
    autoContributionAmount: sanitizeAutoContributionAmount(
      input.isRecurring,
      input.autoContributionAmount
    ),
    autoContributionAnchor: sanitizeAutoContributionAnchor(
      input.isRecurring,
      input.autoContributionAnchor
    ),
  } satisfies Partial<Goal>;
}

export function addGoal(data: AppData, input: GoalInput, now = new Date()): AppData {
  const timestamp = now.toISOString();

  return {
    ...data,
    settings: { ...data.settings, hasCompletedOnboarding: true },
    goals: [
      {
        id: crypto.randomUUID(),
        ...applyGoalInput(input),
        autoContributionStartAt: timestamp,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      ...data.goals,
    ],
  };
}

export function updateGoal(
  data: AppData,
  goalId: string,
  input: GoalInput,
  now = new Date()
): AppData {
  const timestamp = now.toISOString();

  return {
    ...data,
    goals: data.goals.map((goal) => {
      if (goal.id !== goalId) {
        return goal;
      }

      const next: Goal = { ...goal, ...applyGoalInput(input), updatedAt: timestamp };
      return {
        ...next,
        autoContributionStartAt: hasContributionScheduleChanged(goal, next)
          ? timestamp
          : goal.autoContributionStartAt,
      };
    }),
  };
}

export function addProgress(
  data: AppData,
  { goalId, amount, view, anchorDate }: ProgressInput,
  now = new Date()
): AppData {
  return {
    ...data,
    progressEvents: [
      createManualProgressEvent(goalId, amount, getManualEntryDate(view, anchorDate, now), now),
      ...data.progressEvents,
    ],
  };
}

/**
 * Sets a goal's total for the selected period to `amount`. Automatic contributions stay, so the
 * manual entries are replaced with one entry for whatever the automatic ones don't cover.
 */
export function replaceGoalProgress(
  data: AppData,
  { goalId, amount, view, anchorDate }: ProgressInput,
  now = new Date()
): AppData {
  const automaticTotal = data.progressEvents
    .filter(
      (event) =>
        event.goalId === goalId &&
        event.source === 'automatic' &&
        (view === 'one-time' || isInView(event.eventDate, view, anchorDate))
    )
    .reduce((total, event) => total + event.amount, 0);
  const manualAmount = amount - automaticTotal;
  const eventDate = getManualEntryDate(view, anchorDate, now);

  return {
    ...data,
    progressEvents: [
      ...(manualAmount !== 0
        ? [createManualProgressEvent(goalId, manualAmount, eventDate, now)]
        : []),
      ...data.progressEvents.filter((event) => {
        if (event.goalId !== goalId || event.source === 'automatic') {
          return true;
        }

        if (view === 'one-time') {
          return false;
        }

        return !isInView(event.eventDate, view, anchorDate);
      }),
    ],
  };
}
