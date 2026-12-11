import { differenceInMinutes, parseISO } from 'date-fns';
import type { MentoredStudent, Session, SessionTaskInput, SessionViewer } from '@/types';
import {
  CANCELLATION_WINDOW_HOURS,
  MEETING_LINK_POLL_MS,
  MEETING_JOIN_OPENS_MINUTES,
  MEETING_URL_MAX_LENGTH,
  PAYMENT_CONFIRM_MAX_CHECKS,
  PAYMENT_CONFIRM_POLL_MS,
  REVIEW_MAX_LENGTH,
  REVIEW_MIN_LENGTH,
  SESSION_NOTES_MAX_LENGTH,
  TASK_DETAILS_MAX_LENGTH,
  TASK_TITLE_MAX_LENGTH,
} from '@/config/constants';

// changes inside the window leave the mentor too little notice to fill the slot
export const isInsideChangeWindow = (startsAt: string, now: Date = new Date()) =>
  differenceInMinutes(parseISO(startsAt), now) < CANCELLATION_WINDOW_HOURS * 60;

export const isUpcoming = (s: Session) => s.status === 'PENDING' || s.status === 'CONFIRMED';

export const hasStarted = (s: Session, now: Date = new Date()) => parseISO(s.startsAt) <= now;

export const hasEnded = (s: Session, now: Date = new Date()) => parseISO(s.endsAt) < now;

// mentors use any meeting service, so only https is required; that also rules out javascript: links
export function isJoinableMeetingUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && url.hostname.includes('.') && !url.username && !url.password;
  } catch {
    return false;
  }
}

// empty clears the link
export function meetingUrlError(value: string): string | null {
  const url = value.trim();
  if (!url) return null;
  if (url.length > MEETING_URL_MAX_LENGTH) return `Keep the link under ${MEETING_URL_MAX_LENGTH} characters.`;
  if (!isJoinableMeetingUrl(url)) return 'Enter the full link starting with https://, e.g. https://meet.google.com/abc-defg-hij';
  return null;
}

export const isJoinOpen = (s: Session, now: Date = new Date()) =>
  parseISO(s.startsAt).getTime() - now.getTime() <= MEETING_JOIN_OPENS_MINUTES * 60_000;

// the student has the link from the moment the session is confirmed, so a change must reach them
export const sharesMeetingLink = (s: Session, now: Date = new Date()) => s.status === 'CONFIRMED' && !hasEnded(s, now);

export type JoinState = 'open' | 'early' | 'ended' | 'missing' | 'invalid' | 'unavailable';

// early means the link is known but Join is not open yet
export function joinState(s: Session, now: Date = new Date()): JoinState {
  if (s.status !== 'CONFIRMED') return 'unavailable';
  if (hasEnded(s, now)) return 'ended';
  if (!s.meetingUrl) return 'missing';
  if (!isJoinableMeetingUrl(s.meetingUrl)) return 'invalid';
  return isJoinOpen(s, now) ? 'open' : 'early';
}

// a paid booking is confirmed by its payment, the mentor never has to accept it
export const isPaidSession = (s: Session) => s.price > 0;
export const awaitsPayment = (s: Session) => s.status === 'PENDING' && isPaidSession(s);
export const needsMentorAnswer = (s: Session) => s.status === 'PENDING' && !isPaidSession(s);

export const awaitsMeetingLink = (s: Session, now: Date = new Date()) => s.status === 'CONFIRMED' && !s.meetingUrl && !hasEnded(s, now);

// the mentor closes a session once the meeting has begun
export const canMarkDone = (s: Session, now: Date = new Date()) => s.status === 'CONFIRMED' && hasStarted(s, now);

// sessions the mentor is reminded to mark done and write notes for
export const awaitsCompletion = (s: Session, now: Date = new Date()) => s.status === 'CONFIRMED' && hasEnded(s, now);

export function sessionNotesError(notes: string): string | null {
  const length = notes.trim().length;
  if (!length) return 'Write a few notes for the student.';
  if (length > SESSION_NOTES_MAX_LENGTH) return `Keep the notes under ${SESSION_NOTES_MAX_LENGTH} characters.`;
  return null;
}

// after a PayHere return the booking flips to confirmed once the api hears from PayHere; give up after a while
export function sessionPollInterval(
  s: Session,
  { awaitingPayment, checks }: { awaitingPayment: boolean; checks: number },
  now: Date = new Date(),
): number | false {
  if (awaitingPayment && awaitsPayment(s)) return checks < PAYMENT_CONFIRM_MAX_CHECKS ? PAYMENT_CONFIRM_POLL_MS : false;
  return awaitsMeetingLink(s, now) ? MEETING_LINK_POLL_MS : false;
}

// bookings hold the mentor's profile id, not their account id
export const isSessionMentor = (s: Session, viewer: SessionViewer | null) => !!viewer?.mentorId && s.mentorId === viewer.mentorId;

export const canJoin = (s: Session, viewer: SessionViewer | null) =>
  !!viewer && ((!!s.studentId && s.studentId === viewer.userId) || isSessionMentor(s, viewer));

// a waiting request comes first because it needs an answer
export function nextSessionWith(studentId: string | null, sessions: Session[]) {
  const upcoming = sortByStart(sessions.filter((s) => s.studentId === studentId && isUpcoming(s)));
  return upcoming.find((s) => s.status === 'PENDING') ?? upcoming[0];
}

// a pending request can be withdrawn any time, a confirmed session only outside the change window
export const canCancel = (s: Session, now: Date = new Date()) =>
  s.status === 'PENDING' ? !hasStarted(s, now) : s.status === 'CONFIRMED' && !isInsideChangeWindow(s.startsAt, now);

export const canReschedule = (s: Session, now: Date = new Date()) => isUpcoming(s) && !isInsideChangeWindow(s.startsAt, now);

export const sortByStart =(list: Session[], direction: 'asc' | 'desc' = 'asc') =>
  [...list].sort((a, b) => (direction === 'asc' ? 1 : -1) * (Date.parse(a.startsAt) - Date.parse(b.startsAt)));

export interface TaskErrors {
  title?: string;
  details?: string;
}

export function validateTask({ title, details }: Pick<SessionTaskInput, 'title' | 'details'>): TaskErrors {
  const errors: TaskErrors = {};
  if (!title.trim()) errors.title = 'Give it a short title.';
  else if (title.trim().length > TASK_TITLE_MAX_LENGTH) errors.title = `Keep the title under ${TASK_TITLE_MAX_LENGTH} characters.`;
  if (details.trim().length > TASK_DETAILS_MAX_LENGTH) errors.details = `Keep the details under ${TASK_DETAILS_MAX_LENGTH} characters.`;
  return errors;
}

export interface ReviewErrors {
  rating?: string;
  text?: string;
}

export function validateReview(rating: number, text: string): ReviewErrors {
  const errors: ReviewErrors = {};
  const length = text.trim().length;
  if (rating < 1 || rating > 5) errors.rating = 'Choose a rating from 1 to 5 stars.';
  if (length < REVIEW_MIN_LENGTH) errors.text = `Write at least ${REVIEW_MIN_LENGTH} characters.`;
  else if (length > REVIEW_MAX_LENGTH) errors.text = `Keep it under ${REVIEW_MAX_LENGTH} characters.`;
  return errors;
}

// cancelled sessions do not count as mentoring, newest contact first
export function mentoredStudents(sessions: Session[]): MentoredStudent[] {
  const byStudent = new Map<string, MentoredStudent>();
  for (const s of sessions) {
    if (s.status === 'CANCELLED') continue;
    const key = s.studentId ?? s.studentName;
    const current = byStudent.get(key);
    if (!current) {
      byStudent.set(key, { key, studentId: s.studentId ?? null, name: s.studentName, sessionCount: 1, lastSessionAt: s.startsAt });
    } else {
      current.sessionCount += 1;
      if (parseISO(s.startsAt) > parseISO(current.lastSessionAt)) current.lastSessionAt = s.startsAt;
    }
  }
  return [...byStudent.values()].sort((a, b) => parseISO(b.lastSessionAt).getTime() - parseISO(a.lastSessionAt).getTime());
}
