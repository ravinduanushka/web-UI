import type { PayhereCheckoutResponse } from '@/data/payments';
import { paths } from '@/app/paths';

export const PAYMENT_RETURN_PARAM = 'payment';

export const paymentReturnUrl = (origin: string, bookingId: string) =>
  `${origin}${paths.student.session(bookingId)}?${PAYMENT_RETURN_PARAM}=success`;

// the booking id is only known once checkout is created; the urls are not in the PayHere hash so they can change here.
// a cancelled payment still holds the slot, so it also lands on the session where the student can pay or withdraw
export function returnToSession(checkout: PayhereCheckoutResponse, origin: string): PayhereCheckoutResponse {
  if (!checkout.bookingId) return checkout;
  return {
    ...checkout,
    fields: {
      ...checkout.fields,
      return_url: paymentReturnUrl(origin, checkout.bookingId),
      cancel_url: `${origin}${paths.student.session(checkout.bookingId)}`,
    },
  };
}

// posts a hidden form so the browser goes straight to PayHere's hosted checkout
export function submitPayhereCheckout(checkout: PayhereCheckoutResponse): void {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = checkout.checkoutUrl;

  for (const [key, value] of Object.entries(checkout.fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}
