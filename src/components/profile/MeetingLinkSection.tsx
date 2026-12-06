import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { MeetingLink } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormField } from '@/components/common/FormField';
import { MEETING_LINK_REVEAL_MINUTES, MEETING_URL_MAX_LENGTH } from '@/config/constants';
import { fieldAria } from '@/lib/fieldAria';
import { durationLabel } from '@/lib/format';
import { meetingUrlError } from '@/lib/sessions';
import { ProfileSection } from './ProfileSection';

export const MEETING_LINK_SECTION_ID = 'meeting-link';

interface MeetingLinkSectionProps {
  link: MeetingLink;
  // students whose session is close enough that they already have the link
  studentsInWindow: number;
  saving: boolean;
  onSave: (url: string | null) => Promise<unknown>;
}

const REVEAL = durationLabel(MEETING_LINK_REVEAL_MINUTES);

function windowNote(count: number) {
  if (count === 0) return null;
  const who = count === 1 ? '1 student has a session' : `${count} students have sessions`;
  return `${who} starting within ${REVEAL}. If you change the link now, they get an alert and an email with the new one.`;
}

// kept apart from the profile form because the link is private and saving it can alert students
export function MeetingLinkSection({ link, studentsInWindow, saving, onSave }: MeetingLinkSectionProps) {
  const [value, setValue] = useState(link.url ?? '');
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'saved' | 'error' | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const dirty = value.trim() !== (link.url ?? '');
  const note = windowNote(studentsInWindow);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = meetingUrlError(value);
    setError(problem);
    if (problem) return;
    setStatus(null);
    try {
      await onSave(value.trim() || null);
      setStatus('saved');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : null);
      setStatus('error');
    }
  }

  return (
    <ProfileSection
      id={MEETING_LINK_SECTION_ID}
      title="Meeting link"
      description={`Used for all your sessions. Students who booked and paid get it ${REVEAL} before their session, by email and notification. It is never shown on your public profile.`}
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        <FormField htmlFor="meetingUrl" label="Your meeting link" error={error ?? undefined} hint="Any meeting service, e.g. Google Meet, Zoom or Microsoft Teams">
          <Input
            id="meetingUrl"
            type="url"
            inputMode="url"
            value={value}
            maxLength={MEETING_URL_MAX_LENGTH}
            disabled={saving}
            onChange={(e) => {
              setValue(e.target.value);
              setStatus(null);
            }}
            placeholder="https://meet.google.com/abc-defg-hij"
            {...fieldAria('meetingUrl', error ?? undefined, true)}
          />
        </FormField>
        {!link.url && !dirty && (
          <p className="flex items-start gap-2 rounded-xl bg-brand-soft p-3 text-sm text-ink-secondary">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            Add a link before your first session, otherwise your students have no way to join.
          </p>
        )}
        {note && dirty && (
          <p className="flex items-start gap-2 rounded-xl bg-brand-soft p-3 text-sm text-ink-secondary">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {note}
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p role="status" className="text-sm">
            {status === 'saved' && (
              <span className="flex items-center gap-1.5 text-success">
                <CheckCircle2 className="size-4" aria-hidden /> Meeting link saved
              </span>
            )}
            {status === 'error' && (
              <span className="flex items-center gap-1.5 text-accent">
                <AlertCircle className="size-4 shrink-0" aria-hidden /> The link could not be saved. {saveError || 'Please try again.'}
              </span>
            )}
          </p>
          <Button type="submit" loading={saving} disabled={!dirty}>Save link</Button>
        </div>
      </form>
    </ProfileSection>
  );
}
