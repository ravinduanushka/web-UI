import type { Role } from './user';

export interface MentorApplication {
  id: string;
  name: string;
  email: string;
  title: string;
  organization: string;
  industry: string;
  experienceYears: number;
  submittedAt: string;
  // url is a short lived download link
  documents: { name: string; type: string; url: string | null }[];
}

export type ReportStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';

export interface Report {
  id: string;
  type: string;
  reporter: string;
  reportedUser: string;
  status: ReportStatus;
  // what the reporter wrote
  details: string;
  // ISO-8601 date-time string
  createdAt: string;
  // the admin's note once the report is resolved or dismissed
  resolutionNote: string | null;
}

export interface ReportDecision {
  reportId: string;
  outcome: 'RESOLVED' | 'DISMISSED';
  note: string;
}

export type AccountStatus = 'ACTIVE' | 'SUSPENDED';

// a user account as the admin sees it
export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: AccountStatus;
  // ISO date yyyy-mm-dd
  joinedAt: string;
  // ISO-8601, null when never seen or not reported by the api yet
  lastLoginAt: string | null;
}

export interface AdminStats {
  users: string;
  mentors: string;
  bookings: string;
  revenue: string;
}

export type AdminRange = '7d' | '30d' | '90d' | '12m';

export interface AnalyticsTotals {
  students: number;
  mentors: number;
  approvedMentors: number;
  pendingVerifications: number;
  suspendedUsers: number;
  bookings: number;
  completedSessions: number;
  cancelledBookings: number;
  noShows: number;
  revenue: number;
  refunded: number;
  pendingRefunds: number;
  activeUsers: number;
  logins: number;
  averageRating: number | null;
}

// one bucket of the chosen interval, period is the bucket's first day
export interface AnalyticsPoint {
  period: string;
  newStudents: number;
  newMentors: number;
  bookings: number;
  completedSessions: number;
  cancelledBookings: number;
  revenue: number;
  logins: number;
}

export interface TopMentor {
  mentorId: string;
  userId: string;
  name: string;
  completedSessions: number;
  revenue: number;
  rating: number;
  ratingCount: number;
}

export interface AdminAnalytics {
  interval: 'DAY' | 'WEEK' | 'MONTH';
  totals: AnalyticsTotals;
  series: AnalyticsPoint[];
  topMentors: TopMentor[];
}

// every booking status, including the ones students and mentors never see
export type AdminBookingStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED' | 'NO_SHOW';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type RefundStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REJECTED';

export interface AdminBooking {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  mentorUserId: string;
  mentorName: string;
  mentorEmail: string;
  startsAt: string;
  endsAt: string;
  topic: string;
  status: AdminBookingStatus;
  price: number;
  cancellationReason: string | null;
  meetingProvider: string | null;
  meetingUrl: string | null;
  // when the call actually started and ended
  actualStart: string | null;
  actualEnd: string | null;
  paymentStatus: PaymentStatus | null;
  createdAt: string;
}

export interface AdminRefund {
  id: string;
  paymentId: string;
  bookingId: string;
  studentId: string;
  amount: number;
  reason: string | null;
  adminNote: string | null;
  status: RefundStatus;
  createdAt: string;
  processedAt: string | null;
}

export interface AdminPayment {
  id: string;
  bookingId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  mentorName: string;
  amount: number;
  // LKR 500 kept by MentorConnect, the rest goes to the mentor
  platformFee: number;
  mentorEarning: number;
  provider: string;
  transactionId: string | null;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt: string;
  refund: Pick<AdminRefund, 'id' | 'status' | 'amount'> | null;
  // set once an admin recorded the bank transfer of the mentor's share
  payout: { id: string; paidAt: string } | null;
}

export interface MentorBankAccount {
  bankName: string;
  branch: string;
  accountName: string;
  accountNumber: string;
}

// one payment opened from the admin payments list
export interface AdminPaymentDetail extends Omit<AdminPayment, 'refund' | 'payout'> {
  orderId: string | null;
  studentPhone: string | null;
  mentorUserId: string | null;
  mentorEmail: string | null;
  booking: { id: string; topic: string; status: AdminBookingStatus; startsAt: string; endsAt: string } | null;
  refund: (Pick<AdminRefund, 'id' | 'status' | 'amount' | 'reason' | 'adminNote' | 'createdAt' | 'processedAt'>) | null;
  payout: { id: string; amount: number; reference: string; note: string | null; paidAt: string; paidByName: string | null } | null;
  mentorBankAccount: MentorBankAccount | null;
}

export interface ActivityEntry {
  id: string;
  userId: string | null;
  userName: string;
  userEmail: string | null;
  role: Role | null;
  action: string;
  entityType: string;
  entityId: string | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

// a page from a list the api pages on the server, total tells whether anything was left out
export interface AdminList<T> {
  items: T[];
  total: number;
}

export interface AdminChatParticipant {
  id: string;
  name: string;
  role: Role | null;
  email: string | null;
}

// any conversation on the platform, read only for the admin
export interface AdminConversation {
  id: string;
  participants: AdminChatParticipant[];
  lastMessage: { text: string; sentAt: string } | null;
  messageCount: number;
  createdAt: string;
}

export interface AdminChatMessage {
  id: string;
  senderId: string;
  text: string;
  attachmentKey: string | null;
  sentAt: string;
  readAt: string | null;
}

export interface AdminListFilters {
  range: AdminRange;
  status?: string;
  userId?: string;
  action?: string;
}

export interface AdminUserDetail {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: Role;
  status: AccountStatus;
  joinedAt: string;
  lastLoginAt: string | null;
  loginCount: number;
  student: {
    university: string | null;
    faculty: string | null;
    degree: string | null;
    academicYear: number | null;
    bio: string | null;
    interests: string[];
  } | null;
  mentor: {
    profileId: string;
    title: string | null;
    organization: string | null;
    industry: string | null;
    bio: string | null;
    experienceYears: number;
    hourlyRate: number;
    rating: number;
    ratingCount: number;
    verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
    meetingUrl: string | null;
  } | null;
  stats: {
    bookings: number;
    completedSessions: number;
    cancelledBookings: number;
    noShows: number;
    // paid by a student or earned by a mentor
    amount: number;
  };
}
