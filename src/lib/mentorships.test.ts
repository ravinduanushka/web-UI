import { describe, expect, it } from 'vitest';
import { defaultStartDate, validateMentorshipRequest } from './mentorships';

describe('mentorship requests', () => {
  const now = new Date('2026-11-12T09:00');

  it('starts a week from today by default', () => {
    expect(defaultStartDate(now)).toBe('2026-11-19');
  });

  it('requires a title, goals and a start date that has not passed', () => {
    expect(validateMentorshipRequest({ title: '', goals: ' ', startDate: '2026-11-09' }, now)).toEqual({
      title: 'Give the mentorship a short title.',
      goals: 'Tell the mentor what you want to achieve.',
      startDate: 'Choose today or a later date.',
    });
    expect(validateMentorshipRequest({ title: 'Frontend career', goals: 'Get an internship', startDate: '' }, now)).toEqual({
      startDate: 'Choose a start date.',
    });
    expect(validateMentorshipRequest({ title: 'Frontend career', goals: 'Get an internship', startDate: '2026-11-12' }, now)).toEqual({});
  });
});
