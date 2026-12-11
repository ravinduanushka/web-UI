import { useState, type FormEvent } from 'react';
import { format } from 'date-fns';
import type { MentorshipRequestInput } from '@/types';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FormField } from '@/components/common/FormField';
import { MENTORSHIP_DURATIONS_MONTHS, MENTORSHIP_GOALS_MAX_LENGTH, MENTORSHIP_TITLE_MAX_LENGTH } from '@/config/constants';
import { defaultStartDate, hasErrors, validateMentorshipRequest, type MentorshipErrors } from '@/lib/mentorships';

interface MentorshipRequestDialogProps {
  mentorName: string;
  saving: boolean;
  saveError?: string | null;
  onClose: () => void;
  onSubmit: (input: Omit<MentorshipRequestInput, 'mentorId'>) => void;
}

const DURATION_OPTIONS = MENTORSHIP_DURATIONS_MONTHS.map((m) => ({ value: String(m), label: m < 12 ? `${m} months` : `${m / 12} ${m === 12 ? 'year' : 'years'}` }));

// the student's goals, length and start date, the mentor accepts or declines
export function MentorshipRequestDialog({ mentorName, saving, saveError, onClose, onSubmit }: MentorshipRequestDialogProps) {
  const [title, setTitle] = useState('');
  const [goals, setGoals] = useState('');
  const [durationMonths, setDurationMonths] = useState<number>(MENTORSHIP_DURATIONS_MONTHS[0]);
  const [startDate, setStartDate] = useState(() => defaultStartDate());
  const [attempted, setAttempted] = useState(false);
  const errors: MentorshipErrors = attempted ? validateMentorshipRequest({ title, goals, startDate }) : {};

  function submit(e: FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (!hasErrors(validateMentorshipRequest({ title, goals, startDate }))) onSubmit({ title, goals, durationMonths, startDate });
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Request long term mentorship"
      description={`${mentorName} accepts or declines your request. You can cancel it until they answer. A request not accepted by the start date is cancelled.`}
      className="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="mentorship-form" loading={saving}>Send request</Button>
        </>
      }
    >
      <form id="mentorship-form" noValidate onSubmit={submit} className="space-y-4">
        <FormField htmlFor="mentorship-title" label="Title" required error={errors.title}>
          <Input id="mentorship-title" value={title} maxLength={MENTORSHIP_TITLE_MAX_LENGTH} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Becoming a frontend engineer" aria-invalid={errors.title ? true : undefined} />
        </FormField>
        <FormField htmlFor="mentorship-goals" label="What do you want to achieve?" required error={errors.goals}>
          <Textarea id="mentorship-goals" value={goals} maxLength={MENTORSHIP_GOALS_MAX_LENGTH} onChange={(e) => setGoals(e.target.value)} aria-invalid={errors.goals ? true : undefined} />
        </FormField>
        <FormField htmlFor="mentorship-duration" label="For how long" required>
          <Select id="mentorship-duration" value={String(durationMonths)} onValueChange={(v) => setDurationMonths(Number(v))} placeholder="Choose" options={DURATION_OPTIONS} />
        </FormField>
        <FormField htmlFor="mentorship-start" label="Start date" required error={errors.startDate}>
          <Input id="mentorship-start" type="date" min={format(new Date(), 'yyyy-MM-dd')} value={startDate} onChange={(e) => setStartDate(e.target.value)} aria-invalid={errors.startDate ? true : undefined} />
        </FormField>
        {saveError && <p role="alert" className="text-sm text-accent">{saveError}</p>}
      </form>
    </Dialog>
  );
}
