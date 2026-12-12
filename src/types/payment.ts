import type { AdminBookingStatus, PaymentStatus, RefundStatus } from './admin';

// a payment a student made for one of the mentor's sessions
export interface MentorPayment {
  id: string;
  bookingId: string;
  orderId: string | null;
  amount: number;
  // LKR 500 kept by MentorConnect, the rest is the mentor's
  platformFee: number;
  mentorEarning: number;
  provider: string;
  transactionId: string | null;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt: string;
  student: { id: string; name: string; email: string };
  session: { topic: string; status: AdminBookingStatus; startsAt: string; endsAt: string } | null;
  refund: { status: RefundStatus; amount: number } | null;
}

// totals count only paid payments
export interface MentorPaymentSummary {
  platformFeePerSession: number;
  paidCount: number;
  totalPaid: number;
  platformFees: number;
  totalEarnings: number;
  pendingCount: number;
  refundedCount: number;
  refunded: number;
}
