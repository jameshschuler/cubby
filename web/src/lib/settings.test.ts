import { getExportFileName, getIncomeSummary, parseSavingsRate } from '@/lib/settings';
import { createSettings } from '@/test/factories';

const settings = createSettings();

describe('getIncomeSummary', () => {
  it('shows the amount and frequency', () => {
    expect(getIncomeSummary({ ...settings, incomeAmount: 5000 })).toBe('$5,000 · Monthly');
    expect(getIncomeSummary({ ...settings, incomeAmount: 90000, incomeFrequency: 'yearly' })).toBe(
      '$90,000 · Yearly'
    );
  });

  it('says when income is not set', () => {
    expect(getIncomeSummary({ ...settings, incomeAmount: 0 })).toBe('Not set');
  });
});

describe('parseSavingsRate', () => {
  it.each([
    ['15', 0.15],
    ['15%', 0.15],
    ['12.5', 0.125],
    ['', null],
    ['0', 0],
    ['100', 1],
    ['101', null],
    ['-5', null],
    ['abc', null],
  ])('parses "%s%%" as %s', (text, expected) => {
    expect(parseSavingsRate(text)).toBe(expected);
  });
});

describe('getExportFileName', () => {
  it('names the file after the local date', () => {
    expect(getExportFileName(new Date(2026, 7, 6))).toBe('cubby-export-2026-08-06.json');
  });
});
