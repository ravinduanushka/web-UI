import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RescheduleRequest, RescheduleRequestStatus } from '@/types';
import { api, listAll } from './http';
import { keys } from './keys';
import { toSession, type BookingResponse } from './sessions';

interface RescheduleRequestResponse {
  id: string;
  bookingId: string;
  note: string | null;
  preferredSlotIds: string[];
  status: RescheduleRequestStatus;
  responseNote: string | null;
  newBookingId: string | null;
}

const toRequest = (r: RescheduleRequestResponse): RescheduleRequest => ({
  id: r.id,
  sessionId: r.bookingId,
  note: r.note,
  preferredSlotIds: r.preferredSlotIds,
  status: r.status,
  responseNote: r.responseNote,
  newSessionId: r.newBookingId,
});

export const rescheduleRequestsApi = {
  // newest first
  forSession: (sessionId: string) =>
    listAll<RescheduleRequestResponse>('/api/reschedule-requests', { bookingId: sessionId }).then((list) => list.map(toRequest)),

  // a confirmed session keeps its time until the mentor answers
  create: ({ sessionId, note, preferredSlotIds }: { sessionId: string; note?: string; preferredSlotIds?: string[] }) =>
    api<RescheduleRequestResponse>(`/api/bookings/${sessionId}/reschedule-requests`, {
      method: 'POST',
      body: { note: note?.trim() || undefined, preferredSlotIds: preferredSlotIds?.length ? preferredSlotIds : undefined },
    }).then(toRequest),

  // the mentor picks a free slot, the server moves the session and checks the slot is still free
  approve: ({ requestId, slotId }: { requestId: string; slotId: string }) =>
    api<BookingResponse>(`/api/reschedule-requests/${requestId}/approve`, { method: 'POST', body: { slotId } }).then(toSession),

  reject: ({ requestId, reason }: { requestId: string; reason?: string }) =>
    api<RescheduleRequestResponse>(`/api/reschedule-requests/${requestId}/reject`, {
      method: 'POST',
      body: reason?.trim() ? { reason: reason.trim() } : undefined,
    }).then(toRequest),
};

// under the session key so every session change refreshes it too
export const useRescheduleRequests = (sessionId: string) =>
  useQuery({ queryKey: [...keys.session(sessionId), 'rescheduleRequests'], queryFn: () => rescheduleRequestsApi.forSession(sessionId), enabled: !!sessionId });

// an answer can move a slot and always creates a notification
function useRequestMutation<T, R>(mutationFn: (input: T) => Promise<R>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['sessions'] }),
        client.invalidateQueries({ queryKey: ['session'] }),
        client.invalidateQueries({ queryKey: ['slots'] }),
        client.invalidateQueries({ queryKey: keys.notifications }),
      ]),
  });
}

export const useCreateRescheduleRequest = () => useRequestMutation(rescheduleRequestsApi.create);
export const useApproveRescheduleRequest = () => useRequestMutation(rescheduleRequestsApi.approve);
export const useRejectRescheduleRequest = () => useRequestMutation(rescheduleRequestsApi.reject);
