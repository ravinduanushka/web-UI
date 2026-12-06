import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Slot } from '@/types';
import { InviteSessionDialog } from './InviteSessionDialog';

const slot: Slot = { id: 's1', startsAt: '2030-12-02T04:30:00.000Z', endsAt: '2030-12-02T05:30:00.000Z', status: 'AVAILABLE' };
const loaded = { data: [slot], isPending: false, isError: false, error: null, refetch: vi.fn() };

describe('InviteSessionDialog', () => {
  it('sends the chosen time with the note', () => {
    const onSend = vi.fn();
    render(
      <MemoryRouter>
        <InviteSessionDialog studentName="Kasun" slots={loaded} availabilityHref="/mentor/availability" sending={false} onClose={vi.fn()} onSend={onSend} />
      </MemoryRouter>,
    );
    const send = screen.getByRole('button', { name: /send invitation/i });
    expect(send.hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('group', { name: 'Choose a time' }).querySelector('button')!);
    fireEvent.change(screen.getByLabelText(/note for the student/i), { target: { value: 'Bring your CV' } });
    fireEvent.click(send);
    expect(onSend).toHaveBeenCalledWith({ slot, note: 'Bring your CV' });
  });
});
