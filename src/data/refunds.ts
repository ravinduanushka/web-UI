import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './http';

export interface RefundRecord {
  id: string;
  paymentId: string;
  bookingId: string;
  studentId: string;
  amountCents: number;
  currency: string;
  reason: string | null;
  adminNote: string | null;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REJECTED';
  createdAt: string;
  processedAt: string | null;
}

export const refundsApi = {
  forBooking: (bookingId: string) =>
    api<RefundRecord | null>(`/api/bookings/${bookingId}/refund`),

  request: (input: { bookingId?: string; paymentId?: string; reason: string }) =>
    api<RefundRecord>('/api/refunds', {
      method: 'POST',
      body: input,
    }),
};

export const useBookingRefund = (bookingId: string) =>
  useQuery({
    queryKey: ['booking-refund', bookingId],
    queryFn: () => refundsApi.forBooking(bookingId),
    enabled: !!bookingId,
  });

export const useRequestRefund = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: refundsApi.request,
    onSuccess: (_data, vars) => {
      if (vars.bookingId) {
        void qc.invalidateQueries({ queryKey: ['booking-refund', vars.bookingId] });
        void qc.invalidateQueries({ queryKey: ['booking-payment', vars.bookingId] });
      }
    },
  });
};
