import type {
  AccountStatus,
  AdminBookingStatus,
  MentorshipStatus,
  PaymentStatus,
  RefundStatus,
  ReportStatus,
  SessionStatus,
  SlotStatus,
} from '@/types';
import type { BadgeTone } from '@/components/ui/Badge';

export const sessionStatusMeta: Record<SessionStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: 'Pending', tone: 'brand' },
  CONFIRMED: { label: 'Confirmed', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'accent' },
};

export const mentorshipStatusMeta: Record<MentorshipStatus, { label: string; tone: BadgeTone }> = {
  REQUESTED: { label: 'Waiting for mentor', tone: 'brand' },
  ACTIVE: { label: 'Active', tone: 'success' },
  DECLINED: { label: 'Declined', tone: 'accent' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'neutral' },
  COMPLETED: { label: 'Completed', tone: 'info' },
  CANCELLED: { label: 'Cancelled', tone: 'accent' },
};

export const slotStatusMeta: Record<SlotStatus, { label: string; className: string }> = {
  AVAILABLE: { label: 'Available', className: 'border-success bg-success-soft text-success' },
  HELD: { label: 'On hold', className: 'border-line bg-brand-soft text-ink-secondary' },
  BOOKED: { label: 'Booked', className: 'border-line bg-surface-muted text-ink-muted' },
  BLOCKED: { label: 'Blocked', className: 'border-line bg-surface-subtle text-ink-muted' },
};

export const reportStatusMeta: Record<ReportStatus, { label: string; tone: BadgeTone }> = {
  OPEN: { label: 'Open', tone: 'accent' },
  UNDER_REVIEW: { label: 'Under review', tone: 'brand' },
  RESOLVED: { label: 'Resolved', tone: 'success' },
  DISMISSED: { label: 'Dismissed', tone: 'neutral' },
};

export const accountStatusMeta: Record<AccountStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  SUSPENDED: { label: 'Suspended', tone: 'accent' },
};

export const adminBookingStatusMeta: Record<AdminBookingStatus, { label: string; tone: BadgeTone }> = {
  ...sessionStatusMeta,
  RESCHEDULED: { label: 'Rescheduled', tone: 'neutral' },
  NO_SHOW: { label: 'No show', tone: 'accent' },
};

export const paymentStatusMeta: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: 'Awaiting payment', tone: 'brand' },
  PAID: { label: 'Paid', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'accent' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
};

export const refundStatusMeta: Record<RefundStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: 'Waiting for review', tone: 'brand' },
  COMPLETED: { label: 'Refunded', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'accent' },
  REJECTED: { label: 'Rejected', tone: 'neutral' },
};
