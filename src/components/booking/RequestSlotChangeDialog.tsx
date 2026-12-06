import { useState } from 'react';
import { Clock } from 'lucide-react';
import type { Session, Slot } from '@/types';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Textarea } from '@/components/ui/Input';
import { AsyncContent, type QueryLike } from '@/components/common/AsyncContent';
import { FormField } from '@/components/common/FormField';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { BOOKING_TOPIC_MAX_LENGTH, CANCELLATION_WINDOW_HOURS } from '@/config/constants';
import { formatSessionTime } from '@/lib/format';
import { isInsideChangeWindow } from '@/lib/sessions';
import { SlotPicker } from './SlotPicker';

interface RequestSlotChangeDialogProps {
  session: Session;
  // the mentor's slots, a preferred time is optional
  slots: QueryLike<Slot[]>;
  saving: boolean;
  saveError?: string | null;
  onClose: () => void;
  onSend: (input: { note: string; preferredSlotIds: string[] }) => void;
  now?: Date;
}

// a student cannot move a booked session, they ask the mentor who picks the new time
export function RequestSlotChangeDialog({ session, slots, saving, saveError, onClose, onSend, now = new Date() }: RequestSlotChangeDialogProps) {
  const [note, setNote] = useState('');
  const [preferred, setPreferred] = useState<Slot | null>(null);
  const locked = isInsideChangeWindow(session.startsAt, now);
  const current = Date.parse(session.startsAt);

  return (
    <Dialog
      open
      onClose={onClose}
      title="Request a slot change"
      description={`With ${session.mentorName} · currently ${formatSessionTime(session.startsAt, session.endsAt)}`}
      className="max-w-xl"
      footer={
        locked ? (
          <Button variant="secondary" onClick={onClose}>Close</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={saving}>Keep current time</Button>
            <Button loading={saving} onClick={() => onSend({ note, preferredSlotIds: preferred ? [preferred.id] : [] })}>Send request</Button>
          </>
        )
      }
    >
      {locked ? (
        <p className="flex items-start gap-2 rounded-xl bg-surface-subtle p-3 text-sm text-ink-secondary">
          <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
          This session starts in less than {CANCELLATION_WINDOW_HOURS} hours, so its time can no longer change. Send a message if you cannot attend.
        </p>
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-secondary">
            Your session stays at its current time until {session.mentorName} picks a new one. You will be notified of the answer.
          </p>
          <FormField htmlFor="slot-change-note" label="Why do you need another time?" hint="Optional">
            <Textarea
              id="slot-change-note"
              value={note}
              maxLength={BOOKING_TOPIC_MAX_LENGTH}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. I have an exam that day"
              className="min-h-20"
            />
          </FormField>
          <p className="mb-2 mt-4 text-sm font-medium text-ink">Preferred time (optional)</p>
          <AsyncContent query={slots} loading={<ListSkeleton rows={2} rowClassName="h-14" />}>
            {(list) => (
              <SlotPicker
                slots={list}
                selectedId={preferred?.id ?? null}
                onSelect={setPreferred}
                isPickable={(s) => Date.parse(s.startsAt) !== current && !isInsideChangeWindow(s.startsAt, now)}
                emptyMessage="No other free times right now. You can still send the request."
                now={now}
              />
            )}
          </AsyncContent>
          {saveError && <p role="alert" className="mt-3 text-sm text-accent">{saveError}</p>}
        </>
      )}
    </Dialog>
  );
}
