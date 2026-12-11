import { useState } from 'react';
import { Textarea } from '@/components/ui/Input';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { SESSION_NOTES_MAX_LENGTH } from '@/config/constants';
import { fieldAria } from '@/lib/fieldAria';
import { sessionNotesError } from '@/lib/sessions';

interface CompleteSessionDialogProps {
  studentName: string;
  saving: boolean;
  saveError?: string | null;
  onClose: () => void;
  onSubmit: (notes: string) => void;
}

export function CompleteSessionDialog({ studentName, saving, saveError, onClose, onSubmit }: CompleteSessionDialogProps) {
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const problem = sessionNotesError(notes);
    setError(problem);
    if (!problem) onSubmit(notes.trim());
  }

  return (
    <ConfirmDialog
      open
      onClose={onClose}
      onConfirm={submit}
      loading={saving}
      title="Mark this session as done?"
      description={`${studentName} gets your notes and can then review the session.`}
      confirmLabel="Mark as done"
      cancelLabel="Not yet"
    >
      <FormField htmlFor="sessionNotes" label="Notes for the student" required error={error ?? undefined} hint="What you covered, advice and next steps">
        <Textarea
          id="sessionNotes"
          value={notes}
          maxLength={SESSION_NOTES_MAX_LENGTH}
          disabled={saving}
          onChange={(e) => setNotes(e.target.value)}
          className="min-h-32"
          {...fieldAria('sessionNotes', error ?? undefined, true)}
        />
      </FormField>
      {saveError && <p role="alert" className="mt-3 text-sm text-accent">{saveError}</p>}
    </ConfirmDialog>
  );
}
