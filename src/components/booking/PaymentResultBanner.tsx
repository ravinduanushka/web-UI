import { CheckCircle2, Clock, Loader2 } from 'lucide-react';
import type { Session } from '@/types';
import { Button } from '@/components/ui/Button';
import { formatSessionTime } from '@/lib/format';
import { awaitsPayment } from '@/lib/sessions';

interface PaymentResultBannerProps {
  session: Session;
  // false once the page has stopped re-checking for the confirmation
  checking: boolean;
  onRefresh: () => void;
}

// shown when the student lands back from PayHere
export function PaymentResultBanner({ session, checking, onRefresh }: PaymentResultBannerProps) {
  const when = formatSessionTime(session.startsAt, session.endsAt);

  if (session.status === 'CONFIRMED') {
    return (
      <div role="status" className="flex items-start gap-2 rounded-xl bg-success-soft p-4 text-sm text-success">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          <span className="font-semibold">Payment successful. Your session is confirmed.</span>{' '}
          You meet {session.mentorName} on {when}. {session.mentorName} has been notified, so there is nothing left to wait for.
          The meeting link is below, and you both join with the same link.
        </p>
      </div>
    );
  }

  if (!awaitsPayment(session)) return null;

  if (checking) {
    return (
      <div role="status" className="flex items-start gap-2 rounded-xl bg-brand-soft p-4 text-sm text-ink">
        <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" aria-hidden />
        <p>Payment received. Confirming it with PayHere, this usually takes a few seconds.</p>
      </div>
    );
  }

  return (
    <div role="alert" className="flex flex-col gap-3 rounded-xl bg-accent-soft p-4 text-sm text-ink sm:flex-row sm:items-center">
      <Clock className="size-4 shrink-0 text-accent" aria-hidden />
      <p className="flex-1">
        PayHere has not confirmed the payment yet. If you were charged, the session confirms on its own shortly. Check again in a minute.
      </p>
      <Button size="sm" variant="secondary" onClick={onRefresh}>Check again</Button>
    </div>
  );
}
