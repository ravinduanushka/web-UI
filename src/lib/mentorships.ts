import { addDays, format, isValid, parse, startOfDay } from 'date-fns';
import type { Mentorship } from '@/types';
import { MENTORSHIP_GOALS_MAX_LENGTH, MENTORSHIP_TITLE_MAX_LENGTH } from '@/config/constants';

// a week from today, so the mentor has time to answer
export const defaultStartDate = (now: Date = new Date()) => format(addDays(now, 7), 'yyyy-MM-dd');

export interface MentorshipErrors {
  title?: string;
  goals?: string;
  startDate?: string;
}

export function validateMentorshipRequest(
  values: { title: string; goals: string; startDate: string },
  now: Date = new Date(),
): MentorshipErrors {
  const errors: MentorshipErrors = {};
  const title = values.title.trim();
  const goals = values.goals.trim();
  const start = parse(values.startDate, 'yyyy-MM-dd', new Date());
  if (!title) errors.title = 'Give the mentorship a short title.';
  else if (title.length > MENTORSHIP_TITLE_MAX_LENGTH) errors.title = `Keep the title under ${MENTORSHIP_TITLE_MAX_LENGTH} characters.`;
  if (!goals) errors.goals = 'Tell the mentor what you want to achieve.';
  else if (goals.length > MENTORSHIP_GOALS_MAX_LENGTH) errors.goals = `Keep this under ${MENTORSHIP_GOALS_MAX_LENGTH} characters.`;
  if (!values.startDate || !isValid(start)) errors.startDate = 'Choose a start date.';
  else if (start < startOfDay(now)) errors.startDate = 'Choose today or a later date.';
  return errors;
}

export const hasErrors = (errors: object) => Object.keys(errors).length > 0;

export const isOpenMentorship = (m: Mentorship) => m.status === 'PENDING' || m.status === 'ACTIVE';
