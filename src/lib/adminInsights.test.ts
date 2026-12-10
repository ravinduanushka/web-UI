import { describe, expect, it } from 'vitest';
import { activityLabel, describeUserAgent, percentOf, periodLabel, rangeBounds, toCsv } from './adminInsights';

const now = new Date(2026, 11, 6, 10, 0);

describe('rangeBounds', () => {
  it('counts today as the last day of the range', () => {
    expect(rangeBounds('7d', now)).toEqual({ from: '2026-11-30', to: '2026-12-06', interval: 'DAY' });
    expect(rangeBounds('30d', now)).toEqual({ from: '2026-11-07', to: '2026-12-06', interval: 'DAY' });
  });

  it('groups longer ranges into weeks and months', () => {
    expect(rangeBounds('90d', now).interval).toBe('WEEK');
    expect(rangeBounds('12m', now)).toEqual({ from: '2025-12-06', to: '2026-12-06', interval: 'MONTH' });
  });
});

describe('periodLabel', () => {
  it('shows days for daily and weekly buckets and months for monthly ones', () => {
    expect(periodLabel('2026-11-02', 'WEEK')).toBe('2 Nov');
    expect(periodLabel('2026-11-01', 'MONTH')).toBe('Nov 2026');
  });
});

describe('percentOf', () => {
  it('rounds and has no answer for an empty total', () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(0, 0)).toBeNull();
  });
});

describe('activityLabel', () => {
  it('uses the known wording or turns the code into words', () => {
    expect(activityLabel('LOGIN')).toBe('Signed in');
    expect(activityLabel('GOAL_CREATED')).toBe('Goal created');
  });
});

describe('describeUserAgent', () => {
  it('names the browser and system', () => {
    const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
    const edge = `${chrome} Edg/131.0`;
    const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
    expect(describeUserAgent(chrome)).toBe('Chrome on Windows');
    expect(describeUserAgent(edge)).toBe('Edge on Windows');
    expect(describeUserAgent(iphone)).toBe('Safari on iOS');
    expect(describeUserAgent(null)).toBeNull();
  });
});

describe('toCsv', () => {
  it('quotes commas, quotes and line breaks', () => {
    const csv = toCsv([{ header: 'Name', value: (r: { name: string }) => r.name }], [{ name: 'Silva, "Nimal"' }, { name: 'a\nb' }]);
    expect(csv).toBe('Name\r\n"Silva, ""Nimal"""\r\n"a\nb"');
  });

  it('stops spreadsheet formulas from running', () => {
    const csv = toCsv([{ header: 'Topic', value: (r: { topic: string }) => r.topic }], [{ topic: '=HYPERLINK("x")' }]);
    expect(csv.split('\r\n')[1]).toBe(`"'=HYPERLINK(""x"")"`);
  });

  it('leaves empty values blank', () => {
    expect(toCsv([{ header: 'A', value: () => null }], [{}])).toBe('A\r\n');
  });
});
