import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionsApi } from './sessions';
import { rescheduleRequestsApi } from './rescheduleRequests';

const request = { id: 'r1', bookingId: 'b1', note: 'Exam clash', preferredSlotIds: ['s2'], status: 'PENDING', responseNote: null, newBookingId: null };

function respondWith(body: unknown, status = 200) {
  const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('rescheduleRequestsApi', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('no longer has a way for the student to move a session directly', () => {
    expect('reschedule' in sessionsApi).toBe(false);
  });

  it('asks the mentor for another time with a note and a preferred slot', async () => {
    const fetchMock = respondWith(request, 201);
    const created = await rescheduleRequestsApi.create({ sessionId: 'b1', note: ' Exam clash ', preferredSlotIds: ['s2'] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/api/bookings/b1/reschedule-requests');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ note: 'Exam clash', preferredSlotIds: ['s2'] });
    expect(created).toMatchObject({ id: 'r1', sessionId: 'b1', status: 'PENDING', preferredSlotIds: ['s2'] });
  });

  it('lets the mentor pick the slot and reports a taken one', async () => {
    const fetchMock = respondWith({ status: 409, error: 'CONFLICT', message: 'This time slot has already been booked.' }, 409);
    await expect(rescheduleRequestsApi.approve({ requestId: 'r1', slotId: 's9' })).rejects.toMatchObject({ status: 409 });
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/reschedule-requests/r1/approve');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ slotId: 's9' });
  });

  it('declines a request with a reason', async () => {
    const fetchMock = respondWith({ ...request, status: 'REJECTED', responseNote: 'Not free' });
    const rejected = await rescheduleRequestsApi.reject({ requestId: 'r1', reason: 'Not free' });
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/reschedule-requests/r1/reject');
    expect(rejected).toMatchObject({ status: 'REJECTED', responseNote: 'Not free' });
  });
});
