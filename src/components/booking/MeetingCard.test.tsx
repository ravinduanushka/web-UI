import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Session } from '@/types';
import { MeetingCard } from './MeetingCard';

const now = new Date('2026-11-01T09:00:00Z');
const session = (patch: Partial<Session> = {}): Session => ({
  id: 'b1', mentorId: 'mp1', studentId: 'u1', mentorName: 'Nimal', studentName: 'Kasun', topic: 'CV review', price: 2500,
  status: 'CONFIRMED', meetingUrl: 'https://zoom.us/j/123',
  startsAt: '2026-11-01T09:05:00Z', endsAt: '2026-11-01T10:05:00Z', ...patch,
});
const later = { startsAt: '2026-11-01T12:00:00Z', endsAt: '2026-11-01T13:00:00Z' };

const renderCard = (props: Partial<Parameters<typeof MeetingCard>[0]> = {}) =>
  render(
    <MemoryRouter>
      <MeetingCard session={session()} isParticipant now={now} {...props} />
    </MemoryRouter>,
  );

describe('MeetingCard', () => {
  it('opens the meeting in a new tab without passing the opener', () => {
    const onJoin = vi.fn();
    renderCard({ onJoin });
    const link = screen.getByRole('link', { name: /join meeting/i });
    expect(link.getAttribute('href')).toBe('https://zoom.us/j/123');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    fireEvent.click(link);
    expect(onJoin).toHaveBeenCalledOnce();
  });

  it('shows the student the link and time as soon as the session is confirmed, with Join opening later', () => {
    renderCard({ session: session(later) });
    expect(screen.getByText('https://zoom.us/j/123')).toBeTruthy();
    expect(screen.getByText(/join opens 1 hour before/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /copy meeting link/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /join opens soon/i }).hasAttribute('disabled')).toBe(true);
  });

  it('keeps the link hidden until the payment confirms the session', () => {
    renderCard({ session: session({ ...later, status: 'PENDING' }) });
    expect(screen.getByText(/once the payment is confirmed/i)).toBeTruthy();
    expect(screen.queryByText('https://zoom.us/j/123')).toBeNull();
  });

  it('tells the student when the mentor has not added a link', () => {
    renderCard({ session: session({ ...later, meetingUrl: null }) });
    expect(screen.getByText(/nimal has not added a meeting link yet/i)).toBeTruthy();
  });

  it('always shows the mentor their own link with a way to change it', () => {
    renderCard({ session: session(later), isMentor: true, linkSettingsPath: '/mentor/profile#meeting-link' });
    expect(screen.getByText('https://zoom.us/j/123')).toBeTruthy();
    expect(screen.getByText(/kasun already has this link/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /join opens soon/i }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('link', { name: /change link/i }).getAttribute('href')).toBe('/mentor/profile#meeting-link');
  });

  it('asks a mentor without a link to add one', () => {
    renderCard({ session: session({ ...later, meetingUrl: null }), isMentor: true, linkSettingsPath: '/mentor/profile#meeting-link' });
    expect(screen.getByRole('link', { name: /add meeting link/i })).toBeTruthy();
  });

  it('hides the link from anyone outside the booking', () => {
    renderCard({ isParticipant: false });
    expect(screen.getByText(/only the mentor and student/i)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('never opens an unsafe link', () => {
    renderCard({ session: session({ meetingUrl: 'javascript:alert(1)' }) });
    expect(screen.getByText(/meeting link does not work/i)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
