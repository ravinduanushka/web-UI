import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdminBookingStatus, MentorBankAccountDetails, MentorPayment, MentorPaymentSummary, PaymentStatus, RefundStatus } from '@/types';
import { fromCents } from '@/lib/format';
import { api, listAll } from './http';
import { keys } from './keys';

interface MentorPaymentResponse {
  id: string;
  bookingId: string;
  orderId: string | null;
  amountCents: number;
  platformFeeCents: number;
  mentorEarningCents: number;
  provider: string;
  transactionId: string | null;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt: string;
  student: { id: string; name: string | null; email: string | null };
  booking: { topic: string | null; status: AdminBookingStatus; scheduledStart: string; scheduledEnd: string } | null;
  refund: { status: RefundStatus; amountCents: number } | null;
  payout: { amountCents: number; reference: string; paidAt: string } | null;
}

interface MentorPaymentSummaryResponse {
  platformFeePerSessionCents: number;
  paidCount: number;
  totalPaidCents: number;
  platformFeesCents: number;
  totalEarningsCents: number;
  pendingCount: number;
  refundedCount: number;
  refundedCents: number;
  paidOutCents: number;
  pendingPayoutCents: number;
}

export interface BankAccountInput {
  bankName: string;
  branch: string;
  accountName: string;
  accountNumber: string;
}

const toMentorPayment = (p: MentorPaymentResponse): MentorPayment => ({
  id: p.id,
  bookingId: p.bookingId,
  orderId: p.orderId,
  amount: fromCents(p.amountCents),
  platformFee: fromCents(p.platformFeeCents),
  mentorEarning: fromCents(p.mentorEarningCents),
  provider: p.provider,
  transactionId: p.transactionId,
  status: p.status,
  paidAt: p.paidAt,
  createdAt: p.createdAt,
  student: { id: p.student.id, name: p.student.name ?? 'Student', email: p.student.email ?? '' },
  session: p.booking && {
    topic: p.booking.topic ?? 'Mentoring session',
    status: p.booking.status,
    startsAt: p.booking.scheduledStart,
    endsAt: p.booking.scheduledEnd,
  },
  refund: p.refund && { status: p.refund.status, amount: fromCents(p.refund.amountCents) },
  payout: p.payout && { amount: fromCents(p.payout.amountCents), reference: p.payout.reference, paidAt: p.payout.paidAt },
});

const toSummary = (s: MentorPaymentSummaryResponse): MentorPaymentSummary => ({
  platformFeePerSession: fromCents(s.platformFeePerSessionCents),
  paidCount: s.paidCount,
  totalPaid: fromCents(s.totalPaidCents),
  platformFees: fromCents(s.platformFeesCents),
  totalEarnings: fromCents(s.totalEarningsCents),
  pendingCount: s.pendingCount,
  refundedCount: s.refundedCount,
  refunded: fromCents(s.refundedCents),
  paidOut: fromCents(s.paidOutCents),
  pendingPayout: fromCents(s.pendingPayoutCents),
});

export const mentorPaymentsApi = {
  // the latest 100, the screen filters them on the client
  list: () => listAll<MentorPaymentResponse>('/api/mentors/me/payments').then((rows) => rows.map(toMentorPayment)),
  summary: () => api<MentorPaymentSummaryResponse>('/api/mentors/me/payments/summary').then(toSummary),
  // null until the mentor adds it, only the mentor and admins can read it
  bankAccount: () => api<MentorBankAccountDetails | null>('/api/mentors/me/bank-account'),
  updateBankAccount: (input: BankAccountInput) =>
    api<MentorBankAccountDetails>('/api/mentors/me/bank-account', { method: 'PUT', body: input }),
};

export const useMentorPayments = () => useQuery({ queryKey: keys.mentorPayments, queryFn: mentorPaymentsApi.list });
export const useMentorPaymentSummary = () => useQuery({ queryKey: keys.mentorPaymentSummary, queryFn: mentorPaymentsApi.summary });

export const useMyBankAccount = () => useQuery({ queryKey: keys.myBankAccount, queryFn: mentorPaymentsApi.bankAccount });

export function useUpdateMyBankAccount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: mentorPaymentsApi.updateBankAccount,
    onSuccess: (account) => client.setQueryData(keys.myBankAccount, account),
  });
}
