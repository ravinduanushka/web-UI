import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Session } from '@/types';
import { MeetingCard } from './MeetingCard';

const now = new Date('2026-11-01T09:00:00Z');
const session = (patch: Partial<Session> = {}): Session => ({
  id: 'b1', mentorId: 'mp1', studentId: 'u1', mentorName: 'Nimal', studentName: 'Kasun', topic: 'CV review', price: 0,
  status: 'CONFIRMED', meetingUrl: 'https://meet.google.com/abc-defg-hij',
  startsAt: '2026-11-01T09:05:00Z', endsAt: '2026-11-01T10:05:00Z', ...patch,
});

describe('MeetingCard', () => {
  it('opens the Google Meet in a new tab without passing the opener', () => {
    const onJoin = vi.fn();
    render(<MeetingCard session={session()} isParticipant onJoin={onJoin} now={now} />);
    const link = screen.getByRole('link', { name: /join meeting/i });
    expect(link.getAttribute('href')).toBe('https://meet.google.com/abc-defg-hij');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    fireEvent.click(link);
    expect(onJoin).toHaveBeenCalledOnce();
  });

  it('waits before the join window opens', () => {
    render(<MeetingCard session={session({ startsAt: '2026-11-01T12:00:00Z', endsAt: '2026-11-01T13:00:00Z' })} isParticipant now={now} />);
    expect(screen.getByRole('button', { name: /join opens soon/i }).hasAttribute('disabled')).toBe(true);
    expect(screen.queryByRole('link', { name: /join/i })).toBeNull();
  });

  it('hides the link from anyone outside the booking', () => {
    render(<MeetingCard session={session()} isParticipant={false} now={now} />);
    expect(screen.getByText(/only the mentor and student/i)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button', { name: /copy/i })).toBeNull();
  });

  it('says the link is being created while the backend prepares it', () => {
    render(<MeetingCard session={session({ meetingUrl: null })} isParticipant now={now} />);
    expect(screen.getByText(/meeting link is being created/i)).toBeTruthy();
  });

  it('never offers a link outside Google Meet', () => {
    render(<MeetingCard session={session({ meetingUrl: 'https://evil.example/meet' })} isParticipant now={now} />);
    expect(screen.getByText(/meeting link unavailable/i)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
