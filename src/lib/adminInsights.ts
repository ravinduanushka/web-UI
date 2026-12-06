import { format, parseISO, subDays, subMonths } from 'date-fns';
import type { AdminAnalytics, AdminRange } from '@/types';
import { ACTIVITY_ACTION_LABELS } from '@/config/options';

export interface RangeBounds {
  from: string;
  to: string;
  interval: AdminAnalytics['interval'];
}

const day = (d: Date) => format(d, 'yyyy-MM-dd');

// longer ranges use bigger buckets so a chart never has hundreds of bars
export function rangeBounds(range: AdminRange, now: Date = new Date()): RangeBounds {
  switch (range) {
    case '7d':
      return { from: day(subDays(now, 6)), to: day(now), interval: 'DAY' };
    case '30d':
      return { from: day(subDays(now, 29)), to: day(now), interval: 'DAY' };
    case '90d':
      return { from: day(subDays(now, 89)), to: day(now), interval: 'WEEK' };
    case '12m':
      return { from: day(subMonths(now, 12)), to: day(now), interval: 'MONTH' };
  }
}

export function periodLabel(period: string, interval: AdminAnalytics['interval']) {
  const date = parseISO(period);
  return interval === 'MONTH' ? format(date, 'MMM yyyy') : format(date, 'd MMM');
}

export const percentOf = (part: number, total: number): number | null => (total > 0 ? Math.round((part / total) * 100) : null);

export function activityLabel(action: string) {
  const known = ACTIVITY_ACTION_LABELS[action];
  if (known) return known;
  const words = action.toLowerCase().replace(/_/g, ' ').trim();
  return words ? `${words[0].toUpperCase()}${words.slice(1)}` : 'Activity';
}

// enough to tell devices apart in the log, not a full user agent parser
export function describeUserAgent(userAgent: string | null) {
  if (!userAgent) return null;
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /OPR\//.test(userAgent)
      ? 'Opera'
      : /Firefox\//.test(userAgent)
        ? 'Firefox'
        : /Chrome\//.test(userAgent)
          ? 'Chrome'
          : /Safari\//.test(userAgent)
            ? 'Safari'
            : null;
  const os = /Android/.test(userAgent)
    ? 'Android'
    : /iPhone|iPad/.test(userAgent)
      ? 'iOS'
      : /Windows/.test(userAgent)
        ? 'Windows'
        : /Mac OS X/.test(userAgent)
          ? 'macOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : null;
  if (browser && os) return `${browser} on ${os}`;
  return browser ?? os ?? 'Unknown device';
}

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number | null | undefined;
}

// a leading = + - @ would run as a formula when the file is opened in a spreadsheet
function csvCell(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv<T>(columns: readonly CsvColumn<T>[], rows: readonly T[]) {
  const lines = [columns.map((c) => csvCell(c.header)).join(',')];
  for (const row of rows) lines.push(columns.map((c) => csvCell(c.value(row))).join(','));
  return lines.join('\r\n');
}
