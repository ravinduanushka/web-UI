import { Info } from 'lucide-react';
import { Input, Textarea } from '@/components/ui/Input';
import { Combobox } from '@/components/ui/Combobox';
import { Select } from '@/components/ui/Select';
import { FormField } from '@/components/common/FormField';
import { ACADEMIC_YEARS, INDUSTRIES, UNIVERSITIES } from '@/config/options';
import { MAX_BIO_LENGTH, MAX_EXPERIENCE_YEARS, MEETING_URL_MAX_LENGTH } from '@/config/constants';
import { fieldAria } from '@/lib/fieldAria';
import type { OnboardingErrors } from '@/lib/onboarding';

interface DetailsFieldsProps {
  errors?: OnboardingErrors;
}

interface MentorDetailsFieldsProps extends DetailsFieldsProps {
  askMeetingLink?: boolean;
}

// asked only when the identity provider did not send a name
export function NameFields({ errors = {} }: DetailsFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField htmlFor="firstName" label="First name" required error={errors.firstName}>
        <Input id="firstName" name="firstName" autoComplete="given-name" maxLength={100} required {...fieldAria('firstName', errors.firstName)} />
      </FormField>
      <FormField htmlFor="lastName" label="Last name" required error={errors.lastName}>
        <Input id="lastName" name="lastName" autoComplete="family-name" maxLength={100} required {...fieldAria('lastName', errors.lastName)} />
      </FormField>
    </div>
  );
}

// extra details collected from students after sign up
export function StudentDetailsFields({ errors = {} }: DetailsFieldsProps) {
  return (
    <>
      <FormField htmlFor="university" label="University" required error={errors.university}>
        <Combobox
          id="university"
          name="university"
          placeholder="Start typing your university"
          suggestions={UNIVERSITIES}
          maxLength={200}
          required
          {...fieldAria('university', errors.university)}
        />
      </FormField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField htmlFor="faculty" label="Faculty or degree" required error={errors.faculty}>
          <Input id="faculty" name="faculty" placeholder="e.g. Computer Science" maxLength={200} required {...fieldAria('faculty', errors.faculty)} />
        </FormField>
        <FormField htmlFor="year" label="Academic year" required error={errors.academicYear}>
          <Select id="year" name="year" placeholder="Select year" options={ACADEMIC_YEARS} required {...fieldAria('year', errors.academicYear)} />
        </FormField>
      </div>
    </>
  );
}

// extra details collected from mentors after sign up
export function MentorDetailsFields({ errors = {}, askMeetingLink = false }: MentorDetailsFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField htmlFor="jobTitle" label="Job title" required error={errors.title}>
          <Input id="jobTitle" name="jobTitle" autoComplete="organization-title" required {...fieldAria('jobTitle', errors.title)} />
        </FormField>
        <FormField htmlFor="organization" label="Organisation" required error={errors.organization}>
          <Input id="organization" name="organization" autoComplete="organization" required {...fieldAria('organization', errors.organization)} />
        </FormField>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField htmlFor="field" label="Job field" required error={errors.industry}>
          <Select id="field" name="field" placeholder="Select your field" options={INDUSTRIES} required {...fieldAria('field', errors.industry)} />
        </FormField>
        <FormField htmlFor="experience" label="Years of experience" required error={errors.experienceYears}>
          <Input
            id="experience"
            name="experience"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_EXPERIENCE_YEARS}
            required
            {...fieldAria('experience', errors.experienceYears)}
          />
        </FormField>
      </div>
      <FormField
        htmlFor="bio"
        label="About you"
        required
        error={errors.bio}
        hint="A few lines students see on your profile. You can change it later."
      >
        <Textarea id="bio" name="bio" maxLength={MAX_BIO_LENGTH} required {...fieldAria('bio', errors.bio, true)} />
      </FormField>
      {askMeetingLink && (
        <FormField
          htmlFor="meetingUrl"
          label="Meeting link"
          required
          error={errors.meetingUrl}
          hint="Your Google Meet, Zoom or Teams link. Students get it once they pay, and it is never shown publicly."
        >
          <Input
            id="meetingUrl"
            name="meetingUrl"
            type="url"
            inputMode="url"
            maxLength={MEETING_URL_MAX_LENGTH}
            placeholder="https://meet.google.com/abc-defg-hij"
            required
            {...fieldAria('meetingUrl', errors.meetingUrl, true)}
          />
        </FormField>
      )}
      <p className="flex items-start gap-2 rounded-xl bg-brand-soft p-3 text-sm text-ink-secondary">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Our team reviews every mentor profile before it appears to students. You can start setting up straight away.
      </p>
    </>
  );
}
