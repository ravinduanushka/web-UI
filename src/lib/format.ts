import { format, isSameDay, parseISO } from 'date-fns';
import { CURRENCY, SESSION_LENGTH_MINUTES } from '@/config/constants';

// output example "Mon, 3 Nov 2026"
export const formatDate = (iso: string) => format(parseISO(iso), 'EEE, d MMM yyyy');

// output example "10:00 AM"
export const formatTime = (iso: string) => format(parseISO(iso), 'h:mm a');

// output example "Mon, 3 Nov 2026 · 10:00 AM 11:00 AM"
export const formatSessionTime = (startsAt: string, endsAt: string) =>
  `${formatDate(startsAt)} · ${formatTime(startsAt)} – ${formatTime(endsAt)}`;

// returns the viewer's IANA timezone e.g. "Asia/Colombo"
export const viewerTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

// output example "LKR 2,500"
export const formatPrice = (amount: number) => `${CURRENCY} ${amount.toLocaleString('en-LK')}`;

// the api keeps money in cents, the UI shows whole amounts
export const fromCents = (cents: number) => cents / 100;
export const toCents = (amount: number) => Math.round(amount * 100);

// the api average can have two decimals, cards show one
export const roundRating = (rating: number) => Math.round(rating * 10) / 10;

// output example "1 hour" or "45 minutes"
export const durationLabel = (minutes: number) =>
  minutes % 60 === 0 ? `${minutes / 60} hour${minutes === 60 ? '' : 's'}` : `${minutes} minutes`;

export const sessionLengthLabel = () => durationLabel(SESSION_LENGTH_MINUTES);

// "Nimal Silva" becomes "NS"
export const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

// "Nimal Silva" becomes "Nimal"
export const firstName = (name: string) => name.split(' ')[0];

// time for today, otherwise the date e.g. "9:15 AM" or "27 Oct"
export function formatMessageTime(iso: string, now: Date = new Date()) {
  const date = parseISO(iso);
  if (isSameDay(date, now)) return format(date, 'h:mm a');
  return format(date, date.getFullYear() === now.getFullYear() ? 'd MMM' : 'd MMM yyyy');
}

// output example "27 Oct, 9:15 AM"
export const formatDateTime = (iso: string) => format(parseISO(iso), 'd MMM, h:mm a');
