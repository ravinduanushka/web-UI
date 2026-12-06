import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { RescheduleRequest, Session } from '@/types';
import { SessionActions } from './SessionActions';

const now = new Date('2026-11-01T09:00:00Z');
const session: Session = {
  id: 'b1', mentorId: 'mp1', studentId: 'u1', mentorName: 'Nimal', studentName: 'Kasun', topic: 'CV review', price: 0,
  status: 'CONFIRMED', meetingUrl: null, startsAt: '2026-11-05T09:00:00Z', endsAt: '2026-11-05T10:00:00Z',
};
const change: RescheduleRequest = { id: 'r1', sessionId: 'b1', note: 'Exam clash', preferredSlotIds: [], status: 'PENDING', responseNote: null, newSessionId: null };

const handlers = () => ({
  onAccept: vi.fn(), onDecline: vi.fn(), onCancel: vi.fn(), onRequestChange: vi.fn(), onChooseTime: vi.fn(),
  onDeclineChange: vi.fn(), onComplete: vi.fn(), onReview: vi.fn(), onMessage: vi.fn(),
});

describe('SessionActions slot changes', () => {
  it('gives a student a request, not a direct change', () => {
    const h = handlers();
    render(<SessionActions session={session} viewerRole="STUDENT" now={now} {...h} />);
    expect(screen.queryByRole('button', { name: /change the time|move session/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /change time slot/i }));
    expect(h.onRequestChange).toHaveBeenCalledOnce();
  });

  it('keeps the current time clear while a request waits', () => {
    render(<SessionActions session={session} viewerRole="STUDENT" changeRequest={change} now={now} {...handlers()} />);
    expect(screen.queryByRole('button', { name: /change time slot/i })).toBeNull();
    expect(screen.getByText(/stays at its current time/i)).toBeTruthy();
  });

  it('does not offer a mentor a move without a request', () => {
    render(<SessionActions session={session} viewerRole="MENTOR" now={now} {...handlers()} />);
    expect(screen.queryByRole('button', { name: /choose time|request slot change/i })).toBeNull();
  });

  it('lets the mentor choose a time or decline a request', () => {
    const h = handlers();
    render(<SessionActions session={session} viewerRole="MENTOR" changeRequest={change} now={now} {...h} />);
    expect(screen.getByText(/Exam clash/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /choose time/i }));
    fireEvent.click(screen.getByRole('button', { name: /^decline$/i }));
    expect(h.onChooseTime).toHaveBeenCalledOnce();
    expect(h.onDeclineChange).toHaveBeenCalledOnce();
  });

  it('offers the change while the booking waits for the mentor, but not inside the change window', () => {
    const { unmount } = render(<SessionActions session={{ ...session, status: 'PENDING' }} viewerRole="STUDENT" now={now} {...handlers()} />);
    expect(screen.getByRole('button', { name: /change time slot/i })).toBeTruthy();
    unmount();
    render(<SessionActions session={{ ...session, startsAt: '2026-11-01T12:00:00Z', endsAt: '2026-11-01T13:00:00Z' }} viewerRole="STUDENT" now={now} {...handlers()} />);
    expect(screen.queryByRole('button', { name: /change time slot/i })).toBeNull();
  });
});
