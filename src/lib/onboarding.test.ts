import { describe, expect, it } from 'vitest';
import type { OnboardingDetails } from '@/types';
import { MAX_BIO_LENGTH } from '@/config/constants';
import { academicYearNumber, readOnboardingForm, validateOnboarding } from './onboarding';

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([k, v]) => data.set(k, v));
  return data;
}

describe('onboarding form', () => {
  it('turns the year label into the number the backend stores', () => {
    expect(academicYearNumber('1st year')).toBe(1);
    expect(academicYearNumber('Postgraduate')).toBe(5);
    expect(academicYearNumber('Passed out')).toBe(6);
    expect(academicYearNumber('')).toBeNull();
  });

  it('uses the asgardeo name when it has one', () => {
    const details = readOnboardingForm('STUDENT', form({ firstName: 'Typed', university: 'SLIIT', faculty: ' Computing ', year: '2nd year' }), {
      firstName: 'Ashan',
      lastName: 'Perera',
    });
    expect(details).toEqual({ role: 'STUDENT', firstName: 'Ashan', lastName: 'Perera', university: 'SLIIT', faculty: 'Computing', academicYear: 2 });
  });

  it('reads mentor details and the typed name when asgardeo had none', () => {
    const details = readOnboardingForm(
      'MENTOR',
      form({ firstName: 'Nimal', lastName: 'Silva', jobTitle: 'Engineer', organization: 'WSO2', field: 'Software Engineering', experience: '8', bio: 'Hi' }),
      {},
    );
    expect(details).toMatchObject({ role: 'MENTOR', firstName: 'Nimal', lastName: 'Silva', experienceYears: 8, industry: 'Software Engineering' });
  });
});

describe('validateOnboarding', () => {
  const student: OnboardingDetails = { role: 'STUDENT', firstName: 'Ashan', lastName: 'Perera', university: 'SLIIT', faculty: 'Computing', academicYear: 2 };
  const mentor: OnboardingDetails = {
    role: 'MENTOR',
    firstName: 'Nimal',
    lastName: 'Silva',
    title: 'Engineer',
    organization: 'WSO2',
    industry: 'Software Engineering',
    experienceYears: 8,
    bio: 'I help students into tech.',
  };

  it('accepts complete details', () => {
    expect(validateOnboarding(student)).toEqual({});
    expect(validateOnboarding(mentor)).toEqual({});
  });

  it('asks students for university, faculty and year', () => {
    expect(Object.keys(validateOnboarding({ ...student, university: ' ', faculty: '', academicYear: null }))).toEqual([
      'university',
      'faculty',
      'academicYear',
    ]);
  });

  it('asks mentors for field, title, organisation and a short bio', () => {
    const errors = validateOnboarding({ ...mentor, industry: '', title: '', organization: '', bio: 'x'.repeat(MAX_BIO_LENGTH + 1) });
    expect(Object.keys(errors)).toEqual(['industry', 'title', 'organization', 'bio']);
  });

  it('only accepts whole years of experience from 0 to 50', () => {
    expect(validateOnboarding({ ...mentor, experienceYears: 0 })).toEqual({});
    expect(validateOnboarding({ ...mentor, experienceYears: 51 }).experienceYears).toBeTruthy();
    expect(validateOnboarding({ ...mentor, experienceYears: 2.5 }).experienceYears).toBeTruthy();
    expect(validateOnboarding({ ...mentor, experienceYears: NaN }).experienceYears).toBeTruthy();
  });

  it('requires a working meeting link only when the form asked for one', () => {
    expect(validateOnboarding(mentor).meetingUrl).toBeUndefined();
    expect(validateOnboarding({ ...mentor, meetingUrl: '' }).meetingUrl).toMatch(/add the link/i);
    expect(validateOnboarding({ ...mentor, meetingUrl: 'meet.google.com/abc' }).meetingUrl).toMatch(/https/i);
    expect(validateOnboarding({ ...mentor, meetingUrl: 'https://meet.google.com/abc-defg-hij' })).toEqual({});
  });

  it('reads the meeting link only when the field is on the form', () => {
    const base = { jobTitle: 'Engineer', organization: 'WSO2', field: 'Software Engineering', experience: '8', bio: 'Hi' };
    expect(readOnboardingForm('MENTOR', form(base), { firstName: 'N', lastName: 'S' })).not.toHaveProperty('meetingUrl');
    expect(readOnboardingForm('MENTOR', form({ ...base, meetingUrl: ' https://zoom.us/j/1 ' }), { firstName: 'N', lastName: 'S' })).toMatchObject({ meetingUrl: 'https://zoom.us/j/1' });
  });

  it('needs a name when asgardeo did not send one', () => {
    expect(Object.keys(validateOnboarding({ ...student, firstName: '', lastName: '' }))).toEqual(['firstName', 'lastName']);
    expect(validateOnboarding({ ...student, firstName: '', lastName: '' }, false)).toEqual({});
  });

  it('reads typed text in the experience field as invalid', () => {
    const details = readOnboardingForm('MENTOR', form({ experience: '5 years' }), { firstName: 'A', lastName: 'B' });
    expect(validateOnboarding(details).experienceYears).toBeTruthy();
  });
});
