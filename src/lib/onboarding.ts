import { MAX_BIO_LENGTH, MAX_EXPERIENCE_YEARS } from '@/config/constants';
import { ACADEMIC_YEARS } from '@/config/options';
import type { NewAccount, OnboardingDetails, OnboardingRole } from '@/types';
import type { FieldErrors } from './profile';
import { meetingUrlError } from './sessions';

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();

// "1st year" is 1 and so on, the backend stores the year as a number
export function academicYearNumber(label: string) {
  const index = ACADEMIC_YEARS.indexOf(label);
  return index === -1 ? null : index + 1;
}

// NaN marks text that is not a whole number so validation can reject it
const wholeNumber = (value: string) => (/^\d+$/.test(value) ? Number(value) : NaN);

// the name comes from asgardeo when it has one, otherwise from the name fields on the form
export function readOnboardingForm(role: OnboardingRole, form: FormData, account: Pick<NewAccount, 'firstName' | 'lastName'>): OnboardingDetails {
  const firstName = account.firstName || text(form, 'firstName');
  const lastName = account.lastName || text(form, 'lastName');

  if (role === 'STUDENT') {
    return {
      role,
      firstName,
      lastName,
      university: text(form, 'university'),
      faculty: text(form, 'faculty'),
      academicYear: academicYearNumber(text(form, 'year')),
    };
  }
  return {
    role,
    firstName,
    lastName,
    title: text(form, 'jobTitle'),
    organization: text(form, 'organization'),
    industry: text(form, 'field'),
    experienceYears: wholeNumber(text(form, 'experience')),
    bio: text(form, 'bio'),
    ...(form.has('meetingUrl') ? { meetingUrl: text(form, 'meetingUrl') } : {}),
  };
}

export type OnboardingField =
  | 'firstName' | 'lastName' | 'university' | 'faculty' | 'academicYear' | 'title' | 'organization' | 'industry' | 'experienceYears' | 'bio' | 'meetingUrl';

export type OnboardingErrors = FieldErrors<OnboardingField>;

// the name is checked only when the form asked for it, an existing account already has one
export function validateOnboarding(d: OnboardingDetails, askedForName = true) {
  const errors: OnboardingErrors = {};
  if (askedForName && !d.firstName.trim()) errors.firstName = 'Enter your first name';
  if (askedForName && !d.lastName.trim()) errors.lastName = 'Enter your last name';
  if (d.role === 'STUDENT') {
    if (!d.university.trim()) errors.university = 'Enter your university';
    if (!d.faculty.trim()) errors.faculty = 'Enter your faculty or degree';
    if (d.academicYear === null) errors.academicYear = 'Choose your academic year';
    return errors;
  }
  if (!d.industry) errors.industry = 'Choose your job field';
  if (!d.title.trim()) errors.title = 'Enter your job title';
  if (!d.organization.trim()) errors.organization = 'Enter your organisation';
  if (!Number.isInteger(d.experienceYears) || d.experienceYears < 0 || d.experienceYears > MAX_EXPERIENCE_YEARS) {
    errors.experienceYears = `Enter whole years from 0 to ${MAX_EXPERIENCE_YEARS}`;
  }
  if (!d.bio.trim()) errors.bio = 'Tell students about your background';
  else if (d.bio.length > MAX_BIO_LENGTH) errors.bio = `Keep this under ${MAX_BIO_LENGTH} characters`;
  if (d.meetingUrl !== undefined) {
    const problem = d.meetingUrl ? meetingUrlError(d.meetingUrl) : 'Add the link students use to join your sessions';
    if (problem) errors.meetingUrl = problem;
  }
  return errors;
}
