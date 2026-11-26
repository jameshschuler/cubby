import { createGoal } from '@/test/factories';
import type { GoalInput } from '@/lib/app-data-updates';
import { createLocalRepository } from '@/lib/repository';
import { type AppDataStorage, createAppDataStorage, defaultData } from '@/lib/storage';

const goalInput: GoalInput = {
  name: 'Emergency fund',
  nickname: '',
  origin: '',
  targetAmount: 2500,
  isRecurring: false,
  recurringState: 'month',
};

function createTestRepository() {
  const storage = createAppDataStorage(`test-${crypto.randomUUID()}`);
  return { storage, repository: createLocalRepository(storage) };
}

describe('createLocalRepository', () => {
  it('saves each change and returns the updated data', async () => {
    const { storage, repository } = createTestRepository();

    const data = await repository.addGoal(goalInput);

    expect(data.goals).toHaveLength(1);
    await expect(storage.load()).resolves.toEqual(data);
  });

  it('keeps every change when several happen at once', async () => {
    const { repository } = createTestRepository();

    await Promise.all([
      repository.addGoal({ ...goalInput, name: 'First' }),
      repository.addGoal({ ...goalInput, name: 'Second' }),
      repository.registerLogoTap(),
    ]);

    const data = await repository.load();
    expect(data.goals.map((goal) => goal.name).sort()).toEqual(['First', 'Second']);
    expect(data.settings.logoTapCount).toBe(1);
  });

  it('records and saves automatic contributions that came due when loading', async () => {
    const { storage, repository } = createTestRepository();
    await storage.save({
      ...defaultData,
      goals: [
        createGoal({
          id: 'goal-1',
          isRecurring: true,
          recurringState: 'month',
          autoContributionAmount: 100,
          autoContributionAnchor: '1',
          autoContributionStartAt: new Date(2026, 0, 1).toISOString(),
          createdAt: new Date(2026, 0, 1).toISOString(),
        }),
      ],
    });

    const data = await repository.load();

    expect(data.progressEvents.length).toBeGreaterThan(0);
    expect(data.progressEvents.every((event) => event.source === 'automatic')).toBe(true);
    await expect(storage.load()).resolves.toEqual(data);
  });

  it('updates only the given settings', async () => {
    const { repository } = createTestRepository();

    const data = await repository.updateSettings({ defaultView: 'year' });

    expect(data.settings).toEqual({ ...defaultData.settings, defaultView: 'year' });
  });

  it('erases all data', async () => {
    const { repository } = createTestRepository();
    await repository.addGoal(goalInput);

    await expect(repository.reset()).resolves.toEqual(defaultData);
    await expect(repository.load()).resolves.toEqual(defaultData);
  });

  it('never saves over stored data when loading fails', async () => {
    const save = vi.fn<AppDataStorage['save']>();
    const repository = createLocalRepository({
      load: () => Promise.reject(new Error('storage unavailable')),
      save,
      clear: vi.fn(),
    });

    await expect(repository.addGoal(goalInput)).rejects.toThrow('storage unavailable');
    expect(save).not.toHaveBeenCalled();
  });
});
