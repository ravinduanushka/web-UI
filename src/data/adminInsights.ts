import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AccountStatus,
  ActivityEntry,
  AdminAnalytics,
  AdminBooking,
  AdminBookingStatus,
  AdminList,
  AdminListFilters,
  AdminPayment,
  AdminPaymentDetail,
  AdminRange,
  AdminRefund,
  AdminUserDetail,
  PaymentStatus,
  RefundStatus,
  Role,
} from '@/types';
import { fileUrl } from '@/config/env';
import { fromCents } from '@/lib/format';
import { rangeBounds } from '@/lib/adminInsights';
import { api, type Page } from './http';
import { keys } from './keys';

// the api's largest page, the screens tell the admin when a range holds more than this
const ADMIN_PAGE_SIZE = 100;

interface AnalyticsResponse {
  interval: AdminAnalytics['interval'];
  totals: Omit<AdminAnalytics['totals'], 'revenue' | 'refunded'> & { revenueCents: number; refundedCents: number };
  series: (Omit<AdminAnalytics['series'][number], 'revenue'> & { revenueCents: number })[];
  topMentors: {
    mentorId: string;
    userId: string;
    name: string;
    completedSessions: number;
    revenueCents: number;
    ratingAvg: number;
    ratingCount: number;
  }[];
}

export interface AdminBookingResponse {
  id: string;
  studentId: string;
  studentName: string | null;
  studentEmail: string | null;
  mentorUserId: string;
  mentorName: string | null;
  mentorEmail: string | null;
  scheduledStart: string;
  scheduledEnd: string;
  topic: string | null;
  status: AdminBookingStatus;
  priceCents: number;
  cancellationReason: string | null;
  meetingProvider: string | null;
  // not sent by the api yet, see docs/API_HANDOFF.md
  meetingUrl?: string | null;
  actualStart: string | null;
  actualEnd: string | null;
  paymentStatus: PaymentStatus | null;
  createdAt: string;
}

interface RefundResponse {
  id: string;
  paymentId: string;
  bookingId: string;
  studentId: string;
  amountCents: number;
  reason: string | null;
  adminNote: string | null;
  status: RefundStatus;
  createdAt: string;
  processedAt: string | null;
}

interface AdminPaymentResponse {
  id: string;
  bookingId: string;
  studentId: string;
  studentName: string | null;
  studentEmail: string | null;
  mentorName: string | null;
  amountCents: number;
  platformFeeCents: number;
  mentorEarningCents: number;
  provider: string;
  transactionId: string | null;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt: string;
  refund: { id: string; status: RefundStatus; amountCents: number } | null;
  payout: { id: string; paidAt: string } | null;
}

interface AdminPaymentDetailResponse extends Omit<AdminPaymentResponse, 'refund' | 'payout'> {
  orderId: string | null;
  studentPhone: string | null;
  mentorUserId: string | null;
  mentorEmail: string | null;
  booking: { id: string; topic: string | null; status: AdminBookingStatus; scheduledStart: string; scheduledEnd: string } | null;
  refund: {
    id: string;
    status: RefundStatus;
    amountCents: number;
    reason: string | null;
    adminNote: string | null;
    createdAt: string;
    processedAt: string | null;
  } | null;
  payout: { id: string; amountCents: number; reference: string; note: string | null; paidAt: string; paidByName: string | null } | null;
  mentorBankAccount: { bankName: string; branch: string; accountName: string; accountNumber: string } | null;
}

interface ActivityResponse {
  id: string;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  role: Role | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: { ip?: string; userAgent?: string } | null;
  createdAt: string;
}

interface AdminUserResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  profileImageKey: string | null;
  role: Role;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  createdAt: string;
  lastLoginAt: string | null;
  loginCount: number;
  student: {
    university: string | null;
    faculty: string | null;
    degree: string | null;
    academicYear: number | null;
    bio: string | null;
    interests: string | null;
  } | null;
  mentor: {
    id: string;
    title: string | null;
    organization: string | null;
    industry: string | null;
    bio: string | null;
    experienceYears: number;
    hourlyRateCents: number;
    ratingAvg: number;
    ratingCount: number;
    verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
    // not sent by the api yet, see docs/API_HANDOFF.md
    meetingUrl?: string | null;
  } | null;
  stats: { bookings: number; completedSessions: number; cancelledBookings: number; noShows: number; amountCents: number };
}

const fullName = (first: string, last: string) => `${first} ${last}`.trim();

export const toAnalytics = (a: AnalyticsResponse): AdminAnalytics => {
  const { revenueCents, refundedCents, ...totals } = a.totals;
  return {
    interval: a.interval,
    totals: { ...totals, revenue: fromCents(revenueCents), refunded: fromCents(refundedCents) },
    series: a.series.map(({ revenueCents: cents, ...point }) => ({ ...point, revenue: fromCents(cents) })),
    topMentors: a.topMentors.map((m) => ({
      mentorId: m.mentorId,
      userId: m.userId,
      name: m.name,
      completedSessions: m.completedSessions,
      revenue: fromCents(m.revenueCents),
      rating: m.ratingAvg,
      ratingCount: m.ratingCount,
    })),
  };
};

export const toAdminBooking = (b: AdminBookingResponse): AdminBooking => ({
  id: b.id,
  studentId: b.studentId,
  studentName: b.studentName ?? 'Student',
  studentEmail: b.studentEmail ?? '',
  mentorUserId: b.mentorUserId,
  mentorName: b.mentorName ?? 'Mentor',
  mentorEmail: b.mentorEmail ?? '',
  startsAt: b.scheduledStart,
  endsAt: b.scheduledEnd,
  topic: b.topic || 'Mentoring session',
  status: b.status,
  price: fromCents(b.priceCents),
  cancellationReason: b.cancellationReason,
  meetingProvider: b.meetingProvider,
  meetingUrl: b.meetingUrl ?? null,
  actualStart: b.actualStart,
  actualEnd: b.actualEnd,
  paymentStatus: b.paymentStatus,
  createdAt: b.createdAt,
});

const toRefund = (r: RefundResponse): AdminRefund => ({
  id: r.id,
  paymentId: r.paymentId,
  bookingId: r.bookingId,
  studentId: r.studentId,
  amount: fromCents(r.amountCents),
  reason: r.reason,
  adminNote: r.adminNote,
  status: r.status,
  createdAt: r.createdAt,
  processedAt: r.processedAt,
});

const toPayment = (p: AdminPaymentResponse): AdminPayment => ({
  id: p.id,
  bookingId: p.bookingId,
  studentId: p.studentId,
  studentName: p.studentName ?? 'Student',
  studentEmail: p.studentEmail ?? '',
  mentorName: p.mentorName ?? 'Mentor',
  amount: fromCents(p.amountCents),
  platformFee: fromCents(p.platformFeeCents),
  mentorEarning: fromCents(p.mentorEarningCents),
  provider: p.provider,
  transactionId: p.transactionId,
  status: p.status,
  paidAt: p.paidAt,
  createdAt: p.createdAt,
  refund: p.refund ? { id: p.refund.id, status: p.refund.status, amount: fromCents(p.refund.amountCents) } : null,
  payout: p.payout,
});

const toPaymentDetail = (p: AdminPaymentDetailResponse): AdminPaymentDetail => ({
  ...toPayment({ ...p, refund: null, payout: null }),
  orderId: p.orderId,
  studentPhone: p.studentPhone,
  mentorUserId: p.mentorUserId,
  mentorEmail: p.mentorEmail,
  booking: p.booking && {
    id: p.booking.id,
    topic: p.booking.topic ?? 'Mentoring session',
    status: p.booking.status,
    startsAt: p.booking.scheduledStart,
    endsAt: p.booking.scheduledEnd,
  },
  refund: p.refund && {
    id: p.refund.id,
    status: p.refund.status,
    amount: fromCents(p.refund.amountCents),
    reason: p.refund.reason,
    adminNote: p.refund.adminNote,
    createdAt: p.refund.createdAt,
    processedAt: p.refund.processedAt,
  },
  payout: p.payout && {
    id: p.payout.id,
    amount: fromCents(p.payout.amountCents),
    reference: p.payout.reference,
    note: p.payout.note,
    paidAt: p.payout.paidAt,
    paidByName: p.payout.paidByName,
  },
  mentorBankAccount: p.mentorBankAccount,
});

export const toActivity = (a: ActivityResponse): ActivityEntry => ({
  id: a.id,
  userId: a.userId,
  userName: a.userName ?? (a.userId ? 'Deleted account' : 'System'),
  userEmail: a.userEmail,
  role: a.role,
  action: a.action,
  entityType: a.entityType,
  entityId: a.entityId,
  ip: a.metadata?.ip ?? null,
  userAgent: a.metadata?.userAgent ?? null,
  createdAt: a.createdAt,
});

// a deactivated account cannot sign in either, so it is shown as suspended
const toStatus = (status: AdminUserResponse['accountStatus']): AccountStatus => (status === 'ACTIVE' ? 'ACTIVE' : 'SUSPENDED');

export const toUserDetail = (u: AdminUserResponse): AdminUserDetail => ({
  id: u.id,
  name: fullName(u.firstName, u.lastName),
  email: u.email,
  phone: u.phone,
  avatarUrl: fileUrl(u.profileImageKey),
  role: u.role,
  status: toStatus(u.accountStatus),
  joinedAt: u.createdAt,
  lastLoginAt: u.lastLoginAt,
  loginCount: u.loginCount,
  student: u.student && {
    ...u.student,
    interests: (u.student.interests ?? '').split(',').map((i) => i.trim()).filter(Boolean),
  },
  mentor: u.mentor && {
    profileId: u.mentor.id,
    title: u.mentor.title,
    organization: u.mentor.organization,
    industry: u.mentor.industry,
    bio: u.mentor.bio,
    experienceYears: u.mentor.experienceYears,
    hourlyRate: fromCents(u.mentor.hourlyRateCents),
    rating: u.mentor.ratingAvg,
    ratingCount: u.mentor.ratingCount,
    verificationStatus: u.mentor.verificationStatus,
    meetingUrl: u.mentor.meetingUrl ?? null,
  },
  stats: {
    bookings: u.stats.bookings,
    completedSessions: u.stats.completedSessions,
    cancelledBookings: u.stats.cancelledBookings,
    noShows: u.stats.noShows,
    amount: fromCents(u.stats.amountCents),
  },
});

// 'ALL' is the filters' "any" value, the api treats a missing parameter as any
const listQuery = ({ range, status, userId, action }: AdminListFilters) => {
  const { from, to } = rangeBounds(range);
  return {
    from,
    to,
    status: status === 'ALL' ? undefined : status,
    userId,
    group: action === 'ALL' ? undefined : action,
    size: ADMIN_PAGE_SIZE,
  };
};

const listPage = <R, T>(path: string, filters: AdminListFilters, map: (r: R) => T): Promise<AdminList<T>> =>
  api<Page<R>>(path, { query: listQuery(filters) }).then((p) => ({ items: p.content.map(map), total: p.totalElements }));

export const adminInsightsApi = {
  analytics: (range: AdminRange) => {
    const { from, to, interval } = rangeBounds(range);
    return api<AnalyticsResponse>('/api/admin/analytics', { query: { from, to, interval } }).then(toAnalytics);
  },
  user: (userId: string) => api<AdminUserResponse>(`/api/admin/users/${userId}`).then(toUserDetail),
  bookings: (filters: AdminListFilters) => listPage('/api/admin/bookings', filters, toAdminBooking),
  payments: (filters: AdminListFilters) => listPage('/api/admin/payments', filters, toPayment),
  payment: (paymentId: string) => api<AdminPaymentDetailResponse>(`/api/admin/payments/${paymentId}`).then(toPaymentDetail),
  markPayout: ({ paymentId, reference, note }: { paymentId: string; reference: string; note?: string }) =>
    api<AdminPaymentDetailResponse>(`/api/admin/payments/${paymentId}/payout`, {
      method: 'POST',
      body: { reference: reference.trim(), ...(note?.trim() ? { note: note.trim() } : {}) },
    }).then(toPaymentDetail),
  activity: (filters: AdminListFilters) => listPage('/api/admin/activity', filters, toActivity),

  // live today, the admin sees every student's refund requests
  refunds: () => api<Page<RefundResponse>>('/api/refunds', { query: { size: ADMIN_PAGE_SIZE } }).then((p) => p.content.map(toRefund)),
  decideRefund: ({ refundId, approve, note }: { refundId: string; approve: boolean; note?: string }) =>
    api<unknown>(`/api/refunds/${refundId}/${approve ? 'approve' : 'reject'}`, {
      method: 'POST',
      body: note?.trim() ? { adminNote: note.trim() } : undefined,
    }),
};

// keeps the old list on screen while a new filter loads, so the page does not jump
const listOptions = { placeholderData: keepPreviousData } as const;

export const useAdminAnalytics = (range: AdminRange) =>
  useQuery({ queryKey: keys.adminAnalytics(range), queryFn: () => adminInsightsApi.analytics(range), ...listOptions });
export const useAdminUser = (userId: string) =>
  useQuery({ queryKey: keys.adminUser(userId), queryFn: () => adminInsightsApi.user(userId), enabled: !!userId });
export const useAdminBookings = (filters: AdminListFilters) =>
  useQuery({ queryKey: keys.adminBookings(filters), queryFn: () => adminInsightsApi.bookings(filters), ...listOptions });
export const useAdminPayments = (filters: AdminListFilters, enabled = true) =>
  useQuery({ queryKey: keys.adminPayments(filters), queryFn: () => adminInsightsApi.payments(filters), enabled, ...listOptions });
export const useAdminPayment = (paymentId: string | null) =>
  useQuery({ queryKey: keys.adminPayment(paymentId ?? ''), queryFn: () => adminInsightsApi.payment(paymentId!), enabled: !!paymentId });
export const useAdminActivity = (filters: AdminListFilters) =>
  useQuery({ queryKey: keys.adminActivity(filters), queryFn: () => adminInsightsApi.activity(filters), ...listOptions });
export const useAdminRefunds = () => useQuery({ queryKey: keys.adminRefunds, queryFn: adminInsightsApi.refunds });

// the list badges and the open detail both change
export function useMarkPayout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: adminInsightsApi.markPayout,
    onSuccess: (detail) => {
      client.setQueryData(keys.adminPayment(detail.id), detail);
      return client.invalidateQueries({ queryKey: ['admin', 'payments'] });
    },
  });
}

// a refund changes payments, the booking and the revenue figures
export function useDecideRefund() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: adminInsightsApi.decideRefund,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: keys.adminRefunds }),
        client.invalidateQueries({ queryKey: ['admin', 'payments'] }),
        client.invalidateQueries({ queryKey: ['admin', 'bookings'] }),
        client.invalidateQueries({ queryKey: ['admin', 'analytics'] }),
        client.invalidateQueries({ queryKey: keys.adminStats }),
        client.invalidateQueries({ queryKey: ['sessions'] }),
        client.invalidateQueries({ queryKey: ['slots'] }),
      ]),
  });
}
