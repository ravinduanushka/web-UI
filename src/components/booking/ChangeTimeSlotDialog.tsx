import type { Session } from '@/types';
import { useMentorSlots } from '@/data/mentors';
import { useRescheduleSession } from '@/data/sessions';
import { RescheduleBookingDialog } from './RescheduleBookingDialog';

// move the session to another free time owned by its mentor
export function ChangeTimeSlotDialog({ session, onDone, onClose }: { session: Session; onDone: () => void; onClose: () => void }) {
  const slots = useMentorSlots(session.mentorId ?? '');
  const reschedule = useRescheduleSession();
  return (
    <RescheduleBookingDialog
      session={session}
      slots={slots}
      saving={reschedule.isPending}
      saveError={reschedule.error?.message}
      onClose={onClose}
      onConfirm={(slot) => reschedule.mutate({ sessionId: session.id, slotId: slot.id }, { onSuccess: onDone })}
    />
  );
}
