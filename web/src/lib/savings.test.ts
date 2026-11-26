import { getSavingsTargetLabel, getSavingsTargetSummary } from '@/lib/savings';
import { defaultData } from '@/lib/storage';

describe('getSavingsTargetLabel', () => {
  const settings = defaultData.settings;

  it('describes a savings rate target', () => {
    expect(getSavingsTargetLabel({ ...settings, targetSavingsRate: 0.2 })).toBe(
      'Suggested savings rate: 20% of income'
    );
  });

  it('describes a yearly savings goal', () => {
    expect(
      getSavingsTargetLabel({
        ...settings,
        savingsTargetMode: 'yearly-goal',
        yearlySavingsGoalAmount: 12000,
      })
    ).toBe('Yearly savings goal: $12,000 per year');
  });

  it('has no label when the target is zero', () => {
    expect(getSavingsTargetLabel({ ...settings, targetSavingsRate: 0 })).toBeNull();
    expect(
      getSavingsTargetLabel({
        ...settings,
        savingsTargetMode: 'yearly-goal',
        yearlySavingsGoalAmount: 0,
      })
    ).toBeNull();
  });
});

describe('getSavingsTargetSummary', () => {
  const settings = defaultData.settings;

  it.each([
    [{ targetSavingsRate: 0.2 }, '20% savings rate'],
    [{ savingsTargetMode: 'yearly-goal', yearlySavingsGoalAmount: 12000 }, '$12,000 yearly goal'],
    [{ targetSavingsRate: 0 }, 'Not set'],
    [{ savingsTargetMode: 'yearly-goal', yearlySavingsGoalAmount: 0 }, 'Not set'],
  ] as const)('summarizes %o as %s', (changes, expected) => {
    expect(getSavingsTargetSummary({ ...settings, ...changes })).toBe(expected);
  });
});
