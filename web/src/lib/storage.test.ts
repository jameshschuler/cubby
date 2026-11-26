import { createStore, get, set } from 'idb-keyval';

import { createAppDataStorage, defaultData } from '@/lib/storage';
import type { AppData } from '@/types/app-data';

function createTestStorage() {
  const dbName = `test-${crypto.randomUUID()}`;
  return { storage: createAppDataStorage(dbName), store: createStore(dbName, 'app-data') };
}

describe('createAppDataStorage', () => {
  it('returns default data when storage is empty', async () => {
    const { storage } = createTestStorage();

    await expect(storage.load()).resolves.toEqual(defaultData);
  });

  it('normalizes saved goals, progress events, and settings', async () => {
    const { storage, store } = createTestStorage();
    await set(
      'app-data.v1',
      {
        goals: [
          {
            id: 'goal-1',
            name: 'Brokerage',
            isRecurring: true,
            recurringState: 'month',
            targetAmount: 12000,
            autoContributionAmount: -10,
            autoContributionAnchor: ' 15 ',
            createdAt: '2026-03-01T12:00:00.000Z',
          },
        ],
        progressEvents: [{ id: 'event-1', goalId: 'goal-1', amount: '500', source: 'automatic' }],
        settings: {
          defaultView: 'year',
          targetSavingsRate: 0.25,
          savingsTargetMode: 'yearly-goal',
          yearlySavingsGoalAmount: 24000,
          incomeAmount: 120000,
          incomeFrequency: 'yearly',
          hasCompletedOnboarding: true,
          logoTapCount: 4,
        },
      },
      store
    );

    const data = await storage.load();

    expect(data.goals[0]).toMatchObject({
      id: 'goal-1',
      name: 'Brokerage',
      autoContributionAmount: undefined,
      autoContributionAnchor: '15',
      targetAmount: 12000,
      autoContributionStartAt: '2026-03-01T12:00:00.000Z',
    });
    expect(data.progressEvents[0]).toMatchObject({
      id: 'event-1',
      goalId: 'goal-1',
      amount: 0,
      source: 'automatic',
    });
    expect(data.settings).toEqual({
      defaultView: 'year',
      targetSavingsRate: 0.25,
      savingsTargetMode: 'yearly-goal',
      yearlySavingsGoalAmount: 24000,
      incomeAmount: 120000,
      incomeFrequency: 'yearly',
      hasCompletedOnboarding: true,
      logoTapCount: 4,
    });
  });

  it('replaces unreadable dates so the contribution schedule keeps running', async () => {
    const { storage, store } = createTestStorage();
    await set(
      'app-data.v1',
      {
        goals: [
          {
            id: 'goal-1',
            autoContributionStartAt: 'garbage',
            createdAt: '2026-03-01T12:00:00.000Z',
          },
          { id: 'goal-2', autoContributionStartAt: '', createdAt: 'also garbage' },
        ],
      },
      store
    );

    const [first, second] = (await storage.load()).goals;

    expect(first.autoContributionStartAt).toBe('2026-03-01T12:00:00.000Z');
    expect(Number.isNaN(Date.parse(second.createdAt))).toBe(false);
    expect(second.autoContributionStartAt).toBe(second.createdAt);
  });

  it('refuses to load unreadable data so it is never saved over', async () => {
    const { storage, store } = createTestStorage();
    await set('app-data.v1', 'not an object', store);

    await expect(storage.load()).rejects.toThrow('Saved app data is unreadable');
    await expect(get('app-data.v1', store)).resolves.toBe('not an object');
  });

  it('saves, loads and clears app data', async () => {
    const { storage } = createTestStorage();
    const data: AppData = {
      ...defaultData,
      settings: { ...defaultData.settings, logoTapCount: 3 },
    };

    await storage.save(data);
    await expect(storage.load()).resolves.toEqual(data);

    await storage.clear();
    await expect(storage.load()).resolves.toEqual(defaultData);
  });
});
