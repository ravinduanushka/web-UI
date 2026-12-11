import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Session } from '@/types';
import { SessionActions } from './SessionActions';

const now = new Date('2026-11-01T09:00:00Z');
const session: Session = {
  id: 'b1', mentorId: 'mp1', studentId: 'u1', mentorName: 'Nimal', studentName: 'Kasun', topic: 'CV review', price: 0,
  status: 'CONFIRMED', meetingUrl: null, startsAt: '2026-11-05T09:00:00Z', endsAt: '2026-11-05T10:00:00Z',
};
const handlers = () => ({
  onAccept: vi.fn(), onDecline: vi.fn(), onCancel: vi.fn(), onReschedule: vi.fn(),
  onComplete: vi.fn(), onReview: vi.fn(), onMessage: vi.fn(),
});

describe('SessionActions slot changes', () => {
  it('lets a student open the direct reschedule dialog', () => {
    const h = handlers();
    render(<SessionActions session={session} viewerRole="STUDENT" now={now} {...h} />);
    fireEvent.click(screen.getByRole('button', { name: /change time slot/i }));
    expect(h.onReschedule).toHaveBeenCalledOnce();
  });

  it('does not offer the mentor a reschedule action', () => {
    render(<SessionActions session={session} viewerRole="MENTOR" now={now} {...handlers()} />);
    expect(screen.queryByRole('button', { name: /choose time|request slot change/i })).toBeNull();
  });

  it('offers the change while the booking waits for the mentor, but not inside the change window', () => {
    const { unmount } = render(<SessionActions session={{ ...session, status: 'PENDING' }} viewerRole="STUDENT" now={now} {...handlers()} />);
    expect(screen.getByRole('button', { name: /change time slot/i })).toBeTruthy();
    unmount();
    render(<SessionActions session={{ ...session, startsAt: '2026-11-01T12:00:00Z', endsAt: '2026-11-01T13:00:00Z' }} viewerRole="STUDENT" now={now} {...handlers()} />);
    expect(screen.queryByRole('button', { name: /change time slot/i })).toBeNull();
  });
});

describe('SessionActions completion', () => {
  const started = { ...session, startsAt: '2026-11-01T07:00:00Z', endsAt: '2026-11-01T08:00:00Z' };

  it('asks the mentor to mark an ended session done when mentors complete', () => {
    const h = handlers();
    render(<SessionActions session={started} viewerRole="MENTOR" completedBy="MENTOR" now={now} {...h} />);
    expect(screen.getByText(/this session has ended/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /mark as done and add notes/i }));
    expect(h.onComplete).toHaveBeenCalledOnce();
  });

  it('tells the student the mentor closes the session', () => {
    render(<SessionActions session={started} viewerRole="STUDENT" completedBy="MENTOR" now={now} {...handlers()} />);
    expect(screen.queryByRole('button', { name: /mark as/i })).toBeNull();
    expect(screen.getByText(/nimal marks the session as done/i)).toBeTruthy();
  });

  it('keeps student completion when mentors do not complete', () => {
    render(<SessionActions session={started} viewerRole="MENTOR" now={now} {...handlers()} />);
    expect(screen.queryByRole('button', { name: /mark as/i })).toBeNull();
  });
});
