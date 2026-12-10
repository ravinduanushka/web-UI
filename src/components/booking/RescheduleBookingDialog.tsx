import { useState } from 'react';
import { Clock } from 'lucide-react';
import type { Session, Slot } from '@/types';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { AsyncContent, type QueryLike } from '@/components/common/AsyncContent';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { CANCELLATION_WINDOW_HOURS } from '@/config/constants';
import { formatSessionTime } from '@/lib/format';
import { isInsideChangeWindow } from '@/lib/sessions';
import { SlotPicker } from './SlotPicker';

interface RescheduleBookingDialogProps {
  session: Session;
  slots: QueryLike<Slot[]>;
  saving: boolean;
  saveError?: string | null;
  onClose: () => void;
  onConfirm: (slot: Slot) => void;
  now?: Date;
}

export function RescheduleBookingDialog({ session, slots, saving, saveError, onClose, onConfirm, now = new Date() }: RescheduleBookingDialogProps) {
  const [selected, setSelected] = useState<Slot | null>(null);
  const locked = isInsideChangeWindow(session.startsAt, now);
  const current = Date.parse(session.startsAt);

  return (
    <Dialog
      open
      onClose={onClose}
      title="Change time slot"
      description={`With ${session.mentorName} · currently ${formatSessionTime(session.startsAt, session.endsAt)}`}
      className="max-w-xl"
      footer={
        locked ? (
          <Button variant="secondary" onClick={onClose}>Close</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={saving}>Keep current time</Button>
            <Button disabled={!selected} loading={saving} onClick={() => selected && onConfirm(selected)}>Confirm new time</Button>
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
            Choose an available time. Your session moves to it as soon as you confirm. Times can change up to {CANCELLATION_WINDOW_HOURS} hours before the start.
          </p>
          <AsyncContent query={slots} loading={<ListSkeleton rows={2} rowClassName="h-14" />}>
            {(list) => (
              <SlotPicker
                slots={list}
                selectedId={selected?.id ?? null}
                onSelect={setSelected}
                isPickable={(slot) => Date.parse(slot.startsAt) !== current && !isInsideChangeWindow(slot.startsAt, now)}
                emptyMessage="No other free times right now. You can try again later."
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
