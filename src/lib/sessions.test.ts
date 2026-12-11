import { describe, expect, it } from 'vitest';
import type { Session } from '@/types';
import {
  CANCELLATION_WINDOW_HOURS,
  MEETING_LINK_POLL_MS,
  PAYMENT_CONFIRM_MAX_CHECKS,
  PAYMENT_CONFIRM_POLL_MS,
  REVIEW_MIN_LENGTH,
} from '@/config/constants';
import {
  awaitsCompletion,
  awaitsPayment,
  canMarkDone,
  canCancel,
  canJoin,
  isInsideChangeWindow,
  isJoinableMeetingUrl,
  isSessionMentor,
  joinState,
  meetingUrlError,
  mentoredStudents,
  needsMentorAnswer,
  nextSessionWith,
  sessionNotesError,
  sessionPollInterval,
  sharesMeetingLink,
  validateReview,
  validateTask,
} from './sessions';

const now = new Date('2026-11-01T09:00:00Z');
const hoursFromNow = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();

describe('isInsideChangeWindow', () => {
  it('allows changes before the window', () => {
    expect(isInsideChangeWindow(hoursFromNow(CANCELLATION_WINDOW_HOURS + 1), now)).toBe(false);
    expect(isInsideChangeWindow(hoursFromNow(CANCELLATION_WINDOW_HOURS), now)).toBe(false);
  });

  it('blocks changes inside the window and after the start', () => {
    expect(isInsideChangeWindow(hoursFromNow(CANCELLATION_WINDOW_HOURS - 1), now)).toBe(true);
    expect(isInsideChangeWindow(hoursFromNow(-2), now)).toBe(true);
  });
});

describe('validateReview', () => {
  it('needs a rating and enough text', () => {
    expect(validateReview(0, 'short')).toEqual({ rating: expect.any(String), text: expect.any(String) });
  });

  it('accepts a rated review of the minimum length', () => {
    expect(validateReview(4, 'x'.repeat(REVIEW_MIN_LENGTH))).toEqual({});
  });

  it('ignores surrounding spaces when counting', () => {
    expect(validateReview(5, `  ${'x'.repeat(REVIEW_MIN_LENGTH - 1)}  `).text).toBeDefined();
  });
});

describe('mentoredStudents', () => {
  const session = (over: Partial<Session>): Session => ({
    id: Math.random().toString(), mentorName: 'Nimal Silva', studentName: 'Kavya', topic: 'Topic',
    startsAt: '2026-10-01T10:00:00Z', endsAt: '2026-10-01T11:00:00Z', status: 'COMPLETED', meetingUrl: null, price: 0, ...over,
  });

  it('groups by student, counts sessions and keeps the latest date, newest first', () => {
    const result = mentoredStudents([
      session({ studentId: 's2', studentName: 'Kavya', startsAt: '2026-10-01T10:00:00Z' }),
      session({ studentId: 's2', studentName: 'Kavya', startsAt: '2026-10-20T10:00:00Z', status: 'CONFIRMED' }),
      session({ studentId: 's3', studentName: 'Dilan', startsAt: '2026-10-25T10:00:00Z' }),
    ]);
    expect(result).toEqual([
      { key: 's3', studentId: 's3', name: 'Dilan', sessionCount: 1, lastSessionAt: '2026-10-25T10:00:00Z' },
      { key: 's2', studentId: 's2', name: 'Kavya', sessionCount: 2, lastSessionAt: '2026-10-20T10:00:00Z' },
    ]);
  });

  it('leaves out cancelled sessions and falls back to the name without an id', () => {
    const result = mentoredStudents([
      session({ studentName: 'Tharushi' }),
      session({ studentName: 'Tharushi', status: 'CANCELLED', startsAt: '2026-10-30T10:00:00Z' }),
      session({ studentName: 'Sahan', status: 'CANCELLED' }),
    ]);
    expect(result).toEqual([{ key: 'Tharushi', studentId: null, name: 'Tharushi', sessionCount: 1, lastSessionAt: '2026-10-01T10:00:00Z' }]);
  });
});

describe('session actions', () => {
  const session = (status: Session['status'], startHours: number, meetingUrl: string | null = 'https://meet.google.com/abc-defg-hij'): Session => ({
    id: 'b1', mentorId: 'mp1', studentId: 'u-student', mentorName: 'Nimal', studentName: 'Kasun', topic: 'CV review', price: 2500, meetingUrl, status,
    startsAt: hoursFromNow(startHours), endsAt: hoursFromNow(startHours + 1),
  });

  it('opens Join one hour before the start and closes it after the end', () => {
    expect(joinState(session('CONFIRMED', 2), now)).toBe('early');
    expect(joinState(session('CONFIRMED', 1.01), now)).toBe('early');
    expect(joinState(session('CONFIRMED', 1), now)).toBe('open');
    expect(joinState(session('CONFIRMED', 0.2), now)).toBe('open');
    expect(joinState(session('CONFIRMED', -0.5), now)).toBe('open');
    expect(joinState(session('CONFIRMED', -2), now)).toBe('ended');
    expect(joinState(session('PENDING', 0.2), now)).toBe('unavailable');
    expect(joinState(session('CANCELLED', 0.2), now)).toBe('unavailable');
    expect(joinState(session('COMPLETED', -2), now)).toBe('unavailable');
  });

  it('treats a confirmed session without a link as missing at any time', () => {
    expect(joinState(session('CONFIRMED', 5, null), now)).toBe('missing');
    expect(joinState(session('CONFIRMED', 0.2, null), now)).toBe('missing');
    expect(joinState(session('CONFIRMED', -2, null), now)).toBe('ended');
  });

  it('accepts any https meeting service but never an unsafe link', () => {
    expect(joinState(session('CONFIRMED', 0.2, 'https://us02web.zoom.us/j/123'), now)).toBe('open');
    expect(joinState(session('CONFIRMED', 0.2, 'not a link'), now)).toBe('invalid');
    expect(joinState(session('CONFIRMED', 0.2, 'http://meet.google.com/abc-defg-hij'), now)).toBe('invalid');
  });

  it('finds sessions whose student already has the link', () => {
    expect(sharesMeetingLink(session('CONFIRMED', 72), now)).toBe(true);
    expect(sharesMeetingLink(session('CONFIRMED', -0.5), now)).toBe(true);
    expect(sharesMeetingLink(session('CONFIRMED', -2), now)).toBe(false);
    expect(sharesMeetingLink(session('PENDING', 3), now)).toBe(false);
    expect(sharesMeetingLink(session('CANCELLED', 0.5), now)).toBe(false);
  });

  it('lets the mentor mark a session done once it has started and reminds them after it ends', () => {
    expect(canMarkDone(session('CONFIRMED', 1), now)).toBe(false);
    expect(canMarkDone(session('CONFIRMED', -0.5), now)).toBe(true);
    expect(canMarkDone(session('COMPLETED', -2), now)).toBe(false);
    expect(awaitsCompletion(session('CONFIRMED', -0.5), now)).toBe(false);
    expect(awaitsCompletion(session('CONFIRMED', -2), now)).toBe(true);
    expect(awaitsCompletion(session('CANCELLED', -2), now)).toBe(false);
  });

  it('requires notes for the student within the limit', () => {
    expect(sessionNotesError('   ')).toMatch(/write a few notes/i);
    expect(sessionNotesError('Covered CV structure.')).toBeNull();
    expect(sessionNotesError('x'.repeat(2001))).toMatch(/under 2000/i);
  });

  it('only lets the mentor and the student of the booking join', () => {
    const s = session('CONFIRMED', 0.2);
    expect(canJoin(s, { userId: 'u-student' })).toBe(true);
    expect(canJoin(s, { userId: 'u-mentor', mentorId: 'mp1' })).toBe(true);
    expect(canJoin(s, { userId: 'u-other' })).toBe(false);
    expect(canJoin(s, { userId: 'u-other-mentor', mentorId: 'mp2' })).toBe(false);
    expect(canJoin(s, null)).toBe(false);
    // older records without ids never match an empty id
    expect(canJoin({ ...s, studentId: undefined, mentorId: undefined }, { userId: '', mentorId: null })).toBe(false);
  });

  it('tells the session mentor apart from the student', () => {
    const s = session('CONFIRMED', 0.2);
    expect(isSessionMentor(s, { userId: 'u-mentor', mentorId: 'mp1' })).toBe(true);
    expect(isSessionMentor(s, { userId: 'u-student' })).toBe(false);
  });

  it('lets a pending request be withdrawn freely but guards a confirmed session', () => {
    expect(canCancel(session('PENDING', 1), now)).toBe(true);
    expect(canCancel(session('CONFIRMED', 1), now)).toBe(false);
    expect(canCancel(session('CONFIRMED', CANCELLATION_WINDOW_HOURS + 1), now)).toBe(true);
    expect(canCancel(session('COMPLETED', 48), now)).toBe(false);
  });

  it('validates task titles', () => {
    expect(validateTask({ title: ' ', details: '' })).toEqual({ title: 'Give it a short title.' });
    expect(validateTask({ title: 'Read chapter 3', details: '' })).toEqual({});
  });
});

describe('isJoinableMeetingUrl', () => {
  it('accepts https links on any meeting service', () => {
    expect(isJoinableMeetingUrl('https://meet.google.com/abc-defg-hij')).toBe(true);
    expect(isJoinableMeetingUrl('  https://zoom.us/j/1  ')).toBe(true);
    expect(isJoinableMeetingUrl('https://teams.microsoft.com/l/meetup-join/abc')).toBe(true);
  });

  it('rejects unsafe, incomplete and empty values', () => {
    expect(isJoinableMeetingUrl('http://zoom.us/j/1')).toBe(false);
    expect(isJoinableMeetingUrl('javascript:alert(1)')).toBe(false);
    expect(isJoinableMeetingUrl('https://user:pass@zoom.us/j/1')).toBe(false);
    expect(isJoinableMeetingUrl('https://localhost/room')).toBe(false);
    expect(isJoinableMeetingUrl(null)).toBe(false);
    expect(isJoinableMeetingUrl('')).toBe(false);
  });
});

describe('meetingUrlError', () => {
  it('allows an empty value to clear the link', () => {
    expect(meetingUrlError('  ')).toBeNull();
  });

  it('explains what is wrong with the link', () => {
    expect(meetingUrlError('meet.google.com/abc')).toMatch(/https:\/\//);
    expect(meetingUrlError(`https://zoom.us/${'a'.repeat(600)}`)).toMatch(/under/);
    expect(meetingUrlError('https://zoom.us/j/1')).toBeNull();
  });
});

describe('nextSessionWith', () => {
  const base: Session = {
    id: 'x', studentId: 's1', mentorName: 'Nimal', studentName: 'Kasun', topic: 'Topic', price: 0, meetingUrl: null,
    status: 'CONFIRMED', startsAt: '2026-11-05T10:00:00Z', endsAt: '2026-11-05T11:00:00Z',
  };

  it('puts a waiting request before an earlier confirmed session', () => {
    const list: Session[] = [
      { ...base, id: 'confirmed' },
      { ...base, id: 'request', status: 'PENDING', startsAt: '2026-11-09T10:00:00Z', endsAt: '2026-11-09T11:00:00Z' },
      { ...base, id: 'other', studentId: 's2', status: 'PENDING' },
    ];
    expect(nextSessionWith('s1', list)?.id).toBe('request');
  });

  it('falls back to the earliest upcoming session and skips finished ones', () => {
    const list: Session[] = [
      { ...base, id: 'later', startsAt: '2026-11-09T10:00:00Z' },
      { ...base, id: 'sooner' },
      { ...base, id: 'done', status: 'COMPLETED', startsAt: '2026-10-01T10:00:00Z' },
    ];
    expect(nextSessionWith('s1', list)?.id).toBe('sooner');
    expect(nextSessionWith('s3', list)).toBeUndefined();
  });
});

describe('paid sessions', () => {
  const base: Session = {
    id: 'b1', mentorName: 'Nimal', studentName: 'Kasun', topic: 'CV review', price: 2500, meetingUrl: null,
    status: 'PENDING', startsAt: '2026-11-05T10:00:00Z', endsAt: '2026-11-05T11:00:00Z',
  };

  it('never asks the mentor to accept a paid booking', () => {
    expect(awaitsPayment(base)).toBe(true);
    expect(needsMentorAnswer(base)).toBe(false);
    expect(needsMentorAnswer({ ...base, price: 0 })).toBe(true);
    expect(awaitsPayment({ ...base, status: 'CONFIRMED' })).toBe(false);
  });

  it('checks back after a PayHere return until confirmed, then stops', () => {
    expect(sessionPollInterval(base, { awaitingPayment: true, checks: 1 })).toBe(PAYMENT_CONFIRM_POLL_MS);
    expect(sessionPollInterval(base, { awaitingPayment: true, checks: PAYMENT_CONFIRM_MAX_CHECKS })).toBe(false);
    expect(sessionPollInterval(base, { awaitingPayment: false, checks: 1 })).toBe(false);
  });

  it('keeps checking a confirmed session until its meeting link arrives', () => {
    const confirmed = { ...base, status: 'CONFIRMED' as const };
    const before = new Date('2026-11-05T08:00:00Z');
    expect(sessionPollInterval(confirmed, { awaitingPayment: true, checks: 1 }, before)).toBe(MEETING_LINK_POLL_MS);
    expect(sessionPollInterval({ ...confirmed, meetingUrl: 'https://meet.google.com/abc-defg-hij' }, { awaitingPayment: true, checks: 1 }, before)).toBe(false);
    expect(sessionPollInterval(confirmed, { awaitingPayment: false, checks: 1 }, new Date('2026-11-05T12:00:00Z'))).toBe(false);
  });
});
