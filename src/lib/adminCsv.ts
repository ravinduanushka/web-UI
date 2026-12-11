import type { ActivityEntry, AdminBooking, AdminPayment, AdminRefund, ManagedUser } from '@/types';
import { ROLE_LABELS } from '@/config/options';
import { activityLabel, describeUserAgent, type CsvColumn } from './adminInsights';
import { accountStatusMeta, adminBookingStatusMeta, paymentStatusMeta, refundStatusMeta } from './status';

// what each admin list exports, kept apart from the screens so the columns stay the same everywhere

export const userCsv: CsvColumn<ManagedUser>[] = [
  { header: 'Name', value: (u) => u.name },
  { header: 'Email', value: (u) => u.email },
  { header: 'Role', value: (u) => ROLE_LABELS[u.role] },
  { header: 'Status', value: (u) => accountStatusMeta[u.status].label },
  { header: 'Joined', value: (u) => u.joinedAt },
  { header: 'Last sign-in', value: (u) => u.lastLoginAt },
];

export const bookingCsv: CsvColumn<AdminBooking>[] = [
  { header: 'Booking id', value: (b) => b.id },
  { header: 'Starts', value: (b) => b.startsAt },
  { header: 'Ends', value: (b) => b.endsAt },
  { header: 'Student', value: (b) => b.studentName },
  { header: 'Student email', value: (b) => b.studentEmail },
  { header: 'Mentor', value: (b) => b.mentorName },
  { header: 'Mentor email', value: (b) => b.mentorEmail },
  { header: 'Topic', value: (b) => b.topic },
  { header: 'Status', value: (b) => adminBookingStatusMeta[b.status].label },
  { header: 'Price (LKR)', value: (b) => b.price },
  { header: 'Payment', value: (b) => (b.paymentStatus ? paymentStatusMeta[b.paymentStatus].label : '') },
  { header: 'Meeting link', value: (b) => b.meetingUrl },
  { header: 'Started at', value: (b) => b.actualStart },
  { header: 'Ended at', value: (b) => b.actualEnd },
  { header: 'Cancellation reason', value: (b) => b.cancellationReason },
  { header: 'Booked at', value: (b) => b.createdAt },
];

export const paymentCsv: CsvColumn<AdminPayment>[] = [
  { header: 'Payment id', value: (p) => p.id },
  { header: 'Booking id', value: (p) => p.bookingId },
  { header: 'Date', value: (p) => p.paidAt ?? p.createdAt },
  { header: 'Student', value: (p) => p.studentName },
  { header: 'Student email', value: (p) => p.studentEmail },
  { header: 'Mentor', value: (p) => p.mentorName },
  { header: 'Amount (LKR)', value: (p) => p.amount },
  { header: 'Status', value: (p) => paymentStatusMeta[p.status].label },
  { header: 'Provider', value: (p) => p.provider },
  { header: 'Transaction id', value: (p) => p.transactionId },
  { header: 'Refund', value: (p) => (p.refund ? refundStatusMeta[p.refund.status].label : '') },
];

export const refundCsv: CsvColumn<AdminRefund & { studentName: string }>[] = [
  { header: 'Refund id', value: (r) => r.id },
  { header: 'Booking id', value: (r) => r.bookingId },
  { header: 'Student', value: (r) => r.studentName },
  { header: 'Amount (LKR)', value: (r) => r.amount },
  { header: 'Reason', value: (r) => r.reason },
  { header: 'Status', value: (r) => refundStatusMeta[r.status].label },
  { header: 'Admin note', value: (r) => r.adminNote },
  { header: 'Requested', value: (r) => r.createdAt },
  { header: 'Processed', value: (r) => r.processedAt },
];

export const activityCsv: CsvColumn<ActivityEntry>[] = [
  { header: 'When', value: (a) => a.createdAt },
  { header: 'Name', value: (a) => a.userName },
  { header: 'Email', value: (a) => a.userEmail },
  { header: 'Role', value: (a) => (a.role ? ROLE_LABELS[a.role] : '') },
  { header: 'Activity', value: (a) => activityLabel(a.action) },
  { header: 'Device', value: (a) => describeUserAgent(a.userAgent) },
  { header: 'IP address', value: (a) => a.ip },
];
