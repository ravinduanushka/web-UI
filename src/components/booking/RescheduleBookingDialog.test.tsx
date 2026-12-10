import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Session, Slot } from '@/types';
import { RescheduleBookingDialog } from './RescheduleBookingDialog';

const now = new Date('2026-11-01T09:00:00Z');
const session: Session = {
  id: 'b1', mentorId: 'mp1', studentId: 'u1', mentorName: 'Nimal', studentName: 'Kasun', topic: 'CV review', price: 0,
  status: 'CONFIRMED', meetingUrl: null, startsAt: '2026-11-05T09:00:00Z', endsAt: '2026-11-05T10:00:00Z',
};
const slot: Slot = { id: 's2', startsAt: '2026-11-07T04:30:00.000Z', endsAt: '2026-11-07T05:30:00.000Z', status: 'AVAILABLE' };
const slots = { isPending: false, isError: false, error: null, data: [slot], refetch: vi.fn() } as never;

describe('RescheduleBookingDialog', () => {
  it('requires an available slot and confirms the selected time', () => {
    const onConfirm = vi.fn();
    render(<RescheduleBookingDialog session={session} slots={slots} saving={false} onClose={vi.fn()} onConfirm={onConfirm} now={now} />);

    expect(screen.getByRole('button', { name: /confirm new time/i }).hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('group', { name: 'Choose a time' }).querySelector('button')!);
    fireEvent.click(screen.getByRole('button', { name: /confirm new time/i }));

    expect(onConfirm).toHaveBeenCalledWith(slot);
  });

  it('does not allow confirming when no other free time exists', () => {
    const noSlots = { isPending: false, isError: false, error: null, data: [], refetch: vi.fn() } as never;
    render(<RescheduleBookingDialog session={session} slots={noSlots} saving={false} onClose={vi.fn()} onConfirm={vi.fn()} now={now} />);

    expect(screen.getByText(/no other free times right now/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /confirm new time/i }).hasAttribute('disabled')).toBe(true);
  });

  it('is closed for sessions about to start', () => {
    render(<RescheduleBookingDialog session={{ ...session, startsAt: '2026-11-01T12:00:00Z', endsAt: '2026-11-01T13:00:00Z' }} slots={slots} saving={false} onClose={vi.fn()} onConfirm={vi.fn()} now={now} />);
    expect(screen.queryByRole('button', { name: /confirm new time/i })).toBeNull();
  });
});
