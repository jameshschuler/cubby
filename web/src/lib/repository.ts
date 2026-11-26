import { syncAutomaticContributionEvents } from '@/lib/automatic-contributions';
import { deleteGoalState } from '@/lib/delete-goal';
import {
  addGoal,
  addProgress,
  type GoalInput,
  type ProgressInput,
  replaceGoalProgress,
  updateGoal,
} from '@/lib/app-data-updates';
import { type AppDataStorage, createAppDataStorage, defaultData } from '@/lib/storage';
import type { AppData, UserSettings } from '@/types/app-data';

const LOCK_NAME = 'cubby-app-data';

export function createLocalRepository(storage: AppDataStorage) {
  // Each change reads, updates and saves under a lock shared by all tabs, so two tabs can't
  // overwrite each other's changes.
  const withLock = <T>(task: () => Promise<T>) => navigator.locks.request(LOCK_NAME, task);

  const change = (apply: (data: AppData) => AppData) =>
    withLock(async () => {
      const next = syncAutomaticContributionEvents(apply(await storage.load()));
      await storage.save(next);
      return next;
    });

  return {
    // Also records automatic contributions that have come due since the last load.
    load: () =>
      withLock(async () => {
        const stored = await storage.load();
        const synced = syncAutomaticContributionEvents(stored);
        if (synced.progressEvents.length !== stored.progressEvents.length) {
          await storage.save(synced);
        }
        return synced;
      }),
    addGoal: (input: GoalInput) => change((data) => addGoal(data, input)),
    updateGoal: ({ goalId, input }: { goalId: string; input: GoalInput }) =>
      change((data) => updateGoal(data, goalId, input)),
    deleteGoal: ({
      goalId,
      removeAssociatedData,
    }: {
      goalId: string;
      removeAssociatedData: boolean;
    }) => change((data) => deleteGoalState(data, goalId, removeAssociatedData)),
    addProgress: (input: ProgressInput) => change((data) => addProgress(data, input)),
    replaceGoalProgress: (input: ProgressInput) =>
      change((data) => replaceGoalProgress(data, input)),
    updateSettings: (settings: Partial<UserSettings>) =>
      change((data) => ({ ...data, settings: { ...data.settings, ...settings } })),
    registerLogoTap: () =>
      change((data) => ({
        ...data,
        settings: { ...data.settings, logoTapCount: data.settings.logoTapCount + 1 },
      })),
    reset: () =>
      withLock(async () => {
        await storage.clear();
        return defaultData;
      }),
  };
}

export const repository = createLocalRepository(createAppDataStorage());
