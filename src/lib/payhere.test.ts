import { describe, expect, it } from 'vitest';
import type { PayhereCheckoutResponse } from '@/data/payments';
import { paymentReturnUrl, returnToSession } from './payhere';

const checkout = (bookingId: string | null) =>
  ({ paymentId: 'p1', bookingId, checkoutUrl: 'https://sandbox.payhere.lk/pay/checkout', sandbox: true, fields: { return_url: 'https://app/student/sessions', hash: 'H' } }) as unknown as PayhereCheckoutResponse;

describe('PayHere return', () => {
  it('sends the student back to the booked session', () => {
    expect(paymentReturnUrl('https://app', 'b1')).toBe('https://app/student/sessions/b1?payment=success');
    const result = returnToSession(checkout('b1'), 'https://app');
    expect(result.fields.return_url).toBe('https://app/student/sessions/b1?payment=success');
    expect(result.fields.cancel_url).toBe('https://app/student/sessions/b1');
    expect(result.fields.hash).toBe('H');
  });

  it('keeps the server return url when no booking id came back', () => {
    expect(returnToSession(checkout(null), 'https://app').fields.return_url).toBe('https://app/student/sessions');
  });
});
