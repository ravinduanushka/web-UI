import type { Session } from '@/types';
import { useMentorSlots } from '@/data/mentors';
import { useCreateRescheduleRequest } from '@/data/rescheduleRequests';
import { RequestSlotChangeDialog } from './RequestSlotChangeDialog';

// the student asks the mentor of this session for another time, nothing moves until the mentor answers
export function ChangeTimeSlotDialog({ session, onDone, onClose }: { session: Session; onDone: () => void; onClose: () => void }) {
  const slots = useMentorSlots(session.mentorId ?? '');
  const create = useCreateRescheduleRequest();
  return (
    <RequestSlotChangeDialog
      session={session}
      slots={slots}
      saving={create.isPending}
      saveError={create.error?.message}
      onClose={onClose}
      onSend={({ note, preferredSlotIds }) => create.mutate({ sessionId: session.id, note, preferredSlotIds }, { onSuccess: onDone })}
    />
  );
}
