import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Session, Slot } from '@/types';
import { RequestSlotChangeDialog } from './RequestSlotChangeDialog';

const now = new Date('2026-11-01T09:00:00Z');
const session: Session = {
  id: 'b1', mentorId: 'mp1', studentId: 'u1', mentorName: 'Nimal', studentName: 'Kasun', topic: 'CV review', price: 0,
  status: 'CONFIRMED', meetingUrl: null, startsAt: '2026-11-05T09:00:00Z', endsAt: '2026-11-05T10:00:00Z',
};
const slot: Slot = { id: 's2', startsAt: '2026-11-07T04:30:00.000Z', endsAt: '2026-11-07T05:30:00.000Z', status: 'AVAILABLE' };
const slots = { isPending: false, isError: false, error: null, data: [slot], refetch: vi.fn() } as never;

describe('RequestSlotChangeDialog', () => {
  it('sends the note and the preferred slot without moving anything itself', () => {
    const onSend = vi.fn();
    render(<RequestSlotChangeDialog session={session} slots={slots} saving={false} onClose={vi.fn()} onSend={onSend} now={now} />);
    fireEvent.change(screen.getByLabelText(/why do you need another time/i), { target: { value: 'Exam clash' } });
    fireEvent.click(screen.getByRole('group', { name: 'Choose a time' }).querySelector('button')!);
    fireEvent.click(screen.getByRole('button', { name: /send request/i }));
    expect(onSend).toHaveBeenCalledWith({ note: 'Exam clash', preferredSlotIds: ['s2'] });
  });

  it('can be sent without a preferred time', () => {
    const onSend = vi.fn();
    render(<RequestSlotChangeDialog session={session} slots={slots} saving={false} onClose={vi.fn()} onSend={onSend} now={now} />);
    fireEvent.click(screen.getByRole('button', { name: /send request/i }));
    expect(onSend).toHaveBeenCalledWith({ note: '', preferredSlotIds: [] });
  });

  it('is closed for sessions about to start', () => {
    render(<RequestSlotChangeDialog session={{ ...session, startsAt: '2026-11-01T12:00:00Z', endsAt: '2026-11-01T13:00:00Z' }} slots={slots} saving={false} onClose={vi.fn()} onSend={vi.fn()} now={now} />);
    expect(screen.queryByRole('button', { name: /send request/i })).toBeNull();
  });
});
