import { defaultData } from '@/lib/storage';
import {
  getEventsInYear,
  getGoalName,
  getMonthlyStats,
  getMonthTotals,
  getStatsEvents,
  getTotal,
  getYearTotals,
  isCurrentYear,
} from '@/lib/stats';
import { createGoal, createProgressEvent } from '@/test/factories';

const event = (id: string, goalId: string, amount: number, year: number, month: number) =>
  createProgressEvent({ id, goalId, amount, eventDate: new Date(year, month, 10).toISOString() });

const data = {
  ...defaultData,
  goals: [createGoal({ id: 'fund', name: 'Emergency fund' })],
  progressEvents: [
    event('a', 'fund', 100, 2025, 11),
    event('b', 'fund', 200, 2026, 0),
    event('c', 'ira', 500, 2026, 2),
    event('d', 'fund', 50, 2026, 2),
  ],
};

describe('getStatsEvents', () => {
  it('returns every event, newest first, for all goals', () => {
    expect(getStatsEvents(data, 'all').map((item) => item.id)).toEqual(['c', 'd', 'b', 'a']);
  });

  it('returns only the selected goal', () => {
    expect(getStatsEvents(data, 'fund').map((item) => item.id)).toEqual(['d', 'b', 'a']);
  });
});

describe('totals', () => {
  const events = getStatsEvents(data, 'all');

  it('adds up all events and the events in a year', () => {
    expect(getTotal(events)).toBe(850);
    expect(getTotal(getEventsInYear(events, 2026))).toBe(750);
  });

  it('groups totals by year, newest first', () => {
    expect(getYearTotals(events)).toEqual([
      { year: 2026, total: 750 },
      { year: 2025, total: 100 },
    ]);
  });

  it('groups a year into twelve months', () => {
    const months = getMonthTotals(getEventsInYear(events, 2026));

    expect(months).toHaveLength(12);
    expect(months[0]).toBe(200);
    expect(months[2]).toBe(550);
    expect(months[1]).toBe(0);
  });
});

describe('getMonthlyStats', () => {
  it('describes the months with savings', () => {
    const yearEvents = [
      event('a', 'fund', 100, 2026, 0),
      event('b', 'fund', 300, 2026, 1),
      event('c', 'fund', 200, 2026, 2),
      event('d', 'fund', 600, 2026, 3),
    ];

    expect(getMonthlyStats(yearEvents)).toEqual({
      average: 300,
      median: 250,
      best: { month: 3, total: 600 },
      weakest: { month: 0, total: 100 },
    });
  });

  it('uses the middle month for an odd count', () => {
    const yearEvents = [
      event('a', 'fund', 100, 2026, 0),
      event('b', 'fund', 300, 2026, 1),
      event('c', 'fund', 900, 2026, 2),
    ];

    expect(getMonthlyStats(yearEvents).median).toBe(300);
  });

  it('counts a month whose entries cancel out', () => {
    const yearEvents = [event('a', 'fund', 100, 2026, 0), event('b', 'fund', -100, 2026, 0)];

    expect(getMonthlyStats(yearEvents).weakest).toEqual({ month: 0, total: 0 });
  });

  it('has nothing to report without savings', () => {
    expect(getMonthlyStats([])).toEqual({ average: 0, median: 0, best: null, weakest: null });
  });
});

describe('getGoalName', () => {
  it('names deleted goals', () => {
    expect(getGoalName(data, 'fund')).toBe('Emergency fund');
    expect(getGoalName(data, 'ira')).toBe('Deleted goal');
  });
});

describe('isCurrentYear', () => {
  it('compares with today', () => {
    const today = new Date(2026, 10, 27);

    expect(isCurrentYear(2026, today)).toBe(true);
    expect(isCurrentYear(2025, today)).toBe(false);
    expect(isCurrentYear(null, today)).toBe(false);
  });
});
