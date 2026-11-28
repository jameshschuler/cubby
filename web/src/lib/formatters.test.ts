import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  formatUpdatedDate,
} from '@/lib/formatters';

describe('formatCurrency', () => {
  it.each([
    [1200, '$1,200'],
    [12.5, '$12.50'],
    [0, '$0'],
  ])('formats %d as %s', (amount, expected) => {
    expect(formatCurrency(amount)).toBe(expected);
  });
});

describe('formatPercent', () => {
  it('rounds to a whole percent', () => {
    expect(formatPercent(0.156)).toBe('16%');
  });
});

describe('formatUpdatedDate', () => {
  const now = new Date(2026, 10, 26);

  it('leaves out the year for dates in the current year', () => {
    expect(formatUpdatedDate(new Date(2026, 2, 4).toISOString(), now)).toBe(
      new Date(2026, 2, 4).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
    );
  });

  it('includes the year for older dates', () => {
    expect(formatUpdatedDate(new Date(2025, 2, 4).toISOString(), now)).toContain('2025');
  });
});

describe('formatCompactCurrency', () => {
  it.each([
    [0, '$0'],
    [950, '$950'],
    [1500, '$1.5K'],
    [2_000_000, '$2M'],
  ])('formats %d as %s', (amount, expected) => {
    expect(formatCompactCurrency(amount)).toBe(expected);
  });
});
