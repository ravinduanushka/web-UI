import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminInsightsApi, type AdminBookingResponse } from './adminInsights';

function respondWith(body: unknown) {
  const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const page = (content: unknown[], totalElements = content.length) => ({ content, page: 0, size: 100, totalElements, totalPages: 1 });

const booking = (patch: Partial<AdminBookingResponse> = {}): AdminBookingResponse => ({
  id: 'b1', studentId: 'u-s', studentName: 'Kasun Fernando', studentEmail: 'kasun@example.com', mentorUserId: 'u-m',
  mentorName: null, mentorEmail: null, scheduledStart: '2026-12-01T04:30:00.000Z', scheduledEnd: '2026-12-01T05:30:00.000Z',
  topic: null, status: 'NO_SHOW', priceCents: 250000, cancellationReason: null, meetingProvider: 'JITSI', actualStart: null,
  actualEnd: null, paymentStatus: 'PAID', createdAt: '2026-11-28T10:00:00.000Z', ...patch,
});

describe('adminInsightsApi', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks for the range bucketed by its interval and turns cents into amounts', async () => {
    const fetchMock = respondWith({
      interval: 'DAY',
      totals: {
        students: 10, mentors: 4, approvedMentors: 3, pendingVerifications: 1, suspendedUsers: 0, bookings: 6, completedSessions: 3,
        cancelledBookings: 1, noShows: 1, revenueCents: 750000, refundedCents: 250000, pendingRefunds: 1, activeUsers: 8, logins: 20, averageRating: 4.5,
      },
      series: [{ period: '2026-12-01', newStudents: 2, newMentors: 0, bookings: 1, completedSessions: 1, cancelledBookings: 0, revenueCents: 250000, logins: 4 }],
      topMentors: [{ mentorId: 'm1', userId: 'u-m', name: 'Nimal Silva', completedSessions: 3, revenueCents: 750000, ratingAvg: 4.5, ratingCount: 2 }],
    });
    const analytics = await adminInsightsApi.analytics('7d');
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe('/api/admin/analytics');
    expect(url.searchParams.get('interval')).toBe('DAY');
    expect(url.searchParams.get('from')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(analytics.totals).toMatchObject({ revenue: 7500, refunded: 2500 });
    expect(analytics.series[0].revenue).toBe(2500);
    expect(analytics.topMentors[0]).toMatchObject({ revenue: 7500, rating: 4.5 });
  });

  it('lists bookings for the filters and keeps every status, including no-shows', async () => {
    const fetchMock = respondWith(page([booking()], 140));
    const result = await adminInsightsApi.bookings({ range: '30d', status: 'ALL', userId: 'u-s' });
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.searchParams.has('status')).toBe(false);
    expect(url.searchParams.get('userId')).toBe('u-s');
    expect(url.searchParams.get('size')).toBe('100');
    expect(result.total).toBe(140);
    expect(result.items[0]).toMatchObject({ status: 'NO_SHOW', price: 2500, topic: 'Mentoring session', mentorName: 'Mentor' });
  });

  it('sends the activity group as its own parameter', async () => {
    const fetchMock = respondWith(page([
      { id: 'a1', userId: 'u1', userName: null, userEmail: null, role: 'STUDENT', action: 'LOGIN', entityType: 'USER', entityId: 'u1', metadata: { ip: '1.2.3.4', userAgent: 'x' }, createdAt: '2026-12-01T00:00:00Z' },
    ]));
    const result = await adminInsightsApi.activity({ range: '7d', action: 'LOGIN' });
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.get('group')).toBe('LOGIN');
    expect(result.items[0]).toMatchObject({ userName: 'Deleted account', ip: '1.2.3.4' });
  });

  it('approves with a note and rejects without a body when no note is given', async () => {
    const fetchMock = respondWith({});
    await adminInsightsApi.decideRefund({ refundId: 'r1', approve: true, note: '  paid back  ' });
    await adminInsightsApi.decideRefund({ refundId: 'r1', approve: false, note: ' ' });
    expect(fetchMock.mock.calls[0][0]).toContain('/api/refunds/r1/approve');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ adminNote: 'paid back' });
    expect(fetchMock.mock.calls[1][0]).toContain('/api/refunds/r1/reject');
    expect(fetchMock.mock.calls[1][1].body).toBeUndefined();
  });
});
