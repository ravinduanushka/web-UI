import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Session } from '@/types';
import { PaymentResultBanner } from './PaymentResultBanner';

const session = (patch: Partial<Session> = {}): Session => ({
  id: 'b1', mentorName: 'Nimal', studentName: 'Kasun', topic: 'CV review', price: 2500, meetingUrl: null,
  status: 'PENDING', startsAt: '2026-11-05T10:00:00Z', endsAt: '2026-11-05T11:00:00Z', ...patch,
});

describe('PaymentResultBanner', () => {
  it('confirms the session with its time once paid', () => {
    render(<PaymentResultBanner session={session({ status: 'CONFIRMED' })} checking={false} onRefresh={vi.fn()} />);
    expect(screen.getByText(/Payment successful/)).toBeTruthy();
    expect(screen.getByText(/You meet Nimal on/)).toBeTruthy();
  });

  it('shows progress while PayHere confirms', () => {
    render(<PaymentResultBanner session={session()} checking onRefresh={vi.fn()} />);
    expect(screen.getByText(/Confirming it with PayHere/)).toBeTruthy();
  });

  it('lets the student check again when confirmation is slow', () => {
    const onRefresh = vi.fn();
    render(<PaymentResultBanner session={session()} checking={false} onRefresh={onRefresh} />);
    fireEvent.click(screen.getByRole('button', { name: /check again/i }));
    expect(onRefresh).toHaveBeenCalled();
  });

  it('shows nothing for a cancelled booking', () => {
    const { container } = render(<PaymentResultBanner session={session({ status: 'CANCELLED' })} checking={false} onRefresh={vi.fn()} />);
    expect(container.textContent).toBe('');
  });
});
