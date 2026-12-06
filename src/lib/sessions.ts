import { differenceInMinutes, parseISO } from 'date-fns';
import type { MentoredStudent, Session, SessionTaskInput, SessionViewer } from '@/types';
import {
  CANCELLATION_WINDOW_HOURS,
  JOIN_EARLY_MINUTES,
  MEETING_LINK_POLL_MS,
  MEETING_URL_ORIGINS,
  PAYMENT_CONFIRM_MAX_CHECKS,
  PAYMENT_CONFIRM_POLL_MS,
  REVIEW_MAX_LENGTH,
  REVIEW_MIN_LENGTH,
  TASK_DETAILS_MAX_LENGTH,
  TASK_TITLE_MAX_LENGTH,
} from '@/config/constants';

// changes inside the window leave the mentor too little notice to fill the slot
export const isInsideChangeWindow = (startsAt: string, now: Date = new Date()) =>
  differenceInMinutes(parseISO(startsAt), now) < CANCELLATION_WINDOW_HOURS * 60;

export const isUpcoming = (s: Session) => s.status === 'PENDING' || s.status === 'CONFIRMED';

export const hasStarted = (s: Session, now: Date = new Date()) => parseISO(s.startsAt) <= now;

// a meeting room path is required, the bare host is not a meeting
export function isJoinableMeetingUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value.trim());
    return MEETING_URL_ORIGINS.includes(url.origin) && url.pathname.length > 1;
  } catch {
    return false;
  }
}

export type JoinState = 'open' | 'early' | 'ended' | 'preparing' | 'invalid' | 'unavailable';

// both sides use the same link, which opens a little before the start and closes at the end
export function joinState(s: Session, now: Date = new Date()): JoinState {
  if (s.status !== 'CONFIRMED') return 'unavailable';
  if (parseISO(s.endsAt) < now) return 'ended';
  if (!s.meetingUrl) return 'preparing';
  if (!isJoinableMeetingUrl(s.meetingUrl)) return 'invalid';
  return differenceInMinutes(parseISO(s.startsAt), now) > JOIN_EARLY_MINUTES ? 'early' : 'open';
}

// a paid booking is confirmed by its payment, the mentor never has to accept it
export const isPaidSession = (s: Session) => s.price > 0;
export const awaitsPayment = (s: Session) => s.status === 'PENDING' && isPaidSession(s);
export const needsMentorAnswer = (s: Session) => s.status === 'PENDING' && !isPaidSession(s);

// after a PayHere return the booking flips to confirmed once the api hears from PayHere; give up after a while
export function sessionPollInterval(s: Session, { awaitingPayment, checks }: { awaitingPayment: boolean; checks: number }): number | false {
  if (awaitingPayment && awaitsPayment(s)) return checks < PAYMENT_CONFIRM_MAX_CHECKS ? PAYMENT_CONFIRM_POLL_MS : false;
  if (s.status === 'CONFIRMED' && !s.meetingUrl) return MEETING_LINK_POLL_MS;
  return false;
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
