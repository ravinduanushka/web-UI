import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Landmark } from 'lucide-react';
import type { AdminPaymentDetail } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { AsyncContent } from '@/components/common/AsyncContent';
import { FormField } from '@/components/common/FormField';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { useAdminPayment, useMarkPayout } from '@/data/adminInsights';
import { formatDate, formatPrice, formatSessionTime, formatTime } from '@/lib/format';
import { adminBookingStatusMeta, paymentStatusMeta, refundStatusMeta } from '@/lib/status';
import { paths } from '@/app/paths';

interface PaymentDetailDialogProps {
  paymentId: string | null;
  onClose: () => void;
}

const dateTime = (iso: string) => `${formatDate(iso)} · ${formatTime(iso)}`;

function Section({ title, children, after }: { title: string; children: ReactNode; after?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line p-4">
      <h3 className="mb-3 text-sm font-semibold text-ink">{title}</h3>
      <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-3 gap-y-2 text-sm">{children}</dl>
      {after}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{children}</dd>
    </>
  );
}

// the admin sends the mentor's share by bank transfer, then records the bank reference here
function MentorPayout({ payment: p }: { payment: AdminPaymentDetail }) {
  const mark = useMarkPayout();
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const bank = p.mentorBankAccount;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (reference.trim().length < 3) {
      setError('Enter the bank transfer reference (at least 3 characters)');
      return;
    }
    setError(null);
    mark.mutate({ paymentId: p.id, reference, note });
  }

  const canMark = !p.payout && p.status === 'PAID' && p.mentorEarning > 0;
  const form = canMark && (
    <div className="mt-4 space-y-3 rounded-xl bg-surface-subtle p-3">
      <p className="text-sm text-ink-secondary">
        Send {formatPrice(p.mentorEarning)} to the account above with your online banking, then record the transfer here. The mentor sees it on their Payments page.
      </p>
      <form noValidate onSubmit={submit} className="space-y-3">
        <FormField htmlFor="payout-reference" label="Bank transfer reference" required error={error ?? undefined}>
          <Input
            id="payout-reference"
            value={reference}
            maxLength={100}
            placeholder="e.g. BOC-TRX-000123"
            disabled={mark.isPending}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'payout-reference-error' : undefined}
            onChange={(e) => setReference(e.target.value)}
          />
        </FormField>
        <FormField htmlFor="payout-note" label="Note (optional)">
          <Input id="payout-note" value={note} maxLength={500} disabled={mark.isPending} onChange={(e) => setNote(e.target.value)} />
        </FormField>
        {mark.error && <p role="alert" className="text-sm text-accent">{mark.error.message}</p>}
        <Button type="submit" loading={mark.isPending}>
          <Landmark /> Mark as paid to mentor
        </Button>
      </form>
    </div>
  );

  return (
    <Section title="Mentor payout" after={form}>
      <Row label="Mentor gets"><span className="font-semibold tabular-nums">{formatPrice(p.mentorEarning)}</span></Row>
      {bank ? (
        <>
          <Row label="Bank">{bank.bankName}</Row>
          <Row label="Branch">{bank.branch}</Row>
          <Row label="Account name">{bank.accountName}</Row>
          <Row label="Account number"><span className="font-medium tabular-nums">{bank.accountNumber}</span></Row>
        </>
      ) : (
        <Row label="Bank">
          <span className="text-accent">The mentor has not added bank details yet. Ask them to add them in their Profile.</span>
        </Row>
      )}
      {p.payout ? (
        <>
          <Row label="Status">
            <span className="flex items-center gap-1.5 font-medium text-success">
              <CheckCircle2 className="size-4" aria-hidden /> Paid to the mentor
            </span>
          </Row>
          <Row label="Amount sent"><span className="tabular-nums">{formatPrice(p.payout.amount)}</span></Row>
          <Row label="Reference">{p.payout.reference}</Row>
          {p.payout.note && <Row label="Note">{p.payout.note}</Row>}
          <Row label="Paid on">{dateTime(p.payout.paidAt)}</Row>
          {p.payout.paidByName && <Row label="Recorded by">{p.payout.paidByName}</Row>}
        </>
      ) : (
        <Row label="Status">
          <span className="text-ink-secondary">{canMark ? 'Not paid to the mentor yet' : 'Nothing to pay out until the payment is paid.'}</span>
        </Row>
      )}
    </Section>
  );
}

// full record of one payment, with the platform fee and the mentor's share
export function PaymentDetailDialog({ paymentId, onClose }: PaymentDetailDialogProps) {
  const payment = useAdminPayment(paymentId);

  return (
    <Dialog open={!!paymentId} onClose={onClose} title="Payment details" className="max-w-2xl">
      <AsyncContent query={payment} loading={<ListSkeleton rows={4} rowClassName="h-24" />}>
        {(p) => {
          const paid = p.status === 'PAID';
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={paymentStatusMeta[p.status].tone}>{paymentStatusMeta[p.status].label}</Badge>
                {p.refund && <Badge tone={refundStatusMeta[p.refund.status].tone}>Refund: {refundStatusMeta[p.refund.status].label}</Badge>}
              </div>

              <Section title="Money split">
                <Row label="Student paid"><span className="font-semibold tabular-nums">{formatPrice(p.amount)}</span></Row>
                <Row label="Platform fee (admin)"><span className="tabular-nums">{formatPrice(p.platformFee)}</span></Row>
                <Row label="Mentor earning"><span className="font-semibold tabular-nums text-success">{formatPrice(p.mentorEarning)}</span></Row>
                {!paid && (
                  <Row label="Note">
                    <span className="text-ink-secondary">
                      {p.status === 'REFUNDED'
                        ? 'This payment was refunded, so no fee or earning is kept.'
                        : 'The split applies only once the payment is paid.'}
                    </span>
                  </Row>
                )}
              </Section>

              <MentorPayout payment={p} />

              <Section title="Payment">
                <Row label="Provider">{p.provider}</Row>
                <Row label="Order id">{p.orderId ?? '—'}</Row>
                <Row label="Transaction id">{p.transactionId ?? 'No transaction yet'}</Row>
                <Row label="Created">{dateTime(p.createdAt)}</Row>
                <Row label="Paid at">{p.paidAt ? dateTime(p.paidAt) : '—'}</Row>
                <Row label="Payment id"><span className="text-xs text-ink-secondary">{p.id}</span></Row>
              </Section>

              <Section title="Student">
                <Row label="Name">
                  <Link to={paths.admin.user(p.studentId)} className="font-medium underline-offset-2 hover:underline" onClick={onClose}>
                    {p.studentName}
                  </Link>
                </Row>
                <Row label="Email">{p.studentEmail || '—'}</Row>
                <Row label="Phone">{p.studentPhone ?? '—'}</Row>
              </Section>

              <Section title="Mentor">
                <Row label="Name">
                  {p.mentorUserId ? (
                    <Link to={paths.admin.user(p.mentorUserId)} className="font-medium underline-offset-2 hover:underline" onClick={onClose}>
                      {p.mentorName}
                    </Link>
                  ) : (
                    p.mentorName
                  )}
                </Row>
                <Row label="Email">{p.mentorEmail ?? '—'}</Row>
              </Section>

              {p.booking && (
                <Section title="Session">
                  <Row label="Topic">{p.booking.topic}</Row>
                  <Row label="When">{formatSessionTime(p.booking.startsAt, p.booking.endsAt)}</Row>
                  <Row label="Booking status">
                    <Badge tone={adminBookingStatusMeta[p.booking.status].tone}>{adminBookingStatusMeta[p.booking.status].label}</Badge>
                  </Row>
                </Section>
              )}

              {p.refund && (
                <Section title="Refund">
                  <Row label="Amount"><span className="tabular-nums">{formatPrice(p.refund.amount)}</span></Row>
                  <Row label="Status">{refundStatusMeta[p.refund.status].label}</Row>
                  <Row label="Reason">{p.refund.reason ?? 'No reason given'}</Row>
                  {p.refund.adminNote && <Row label="Admin note">{p.refund.adminNote}</Row>}
                  <Row label="Requested">{dateTime(p.refund.createdAt)}</Row>
                  {p.refund.processedAt && <Row label="Processed">{dateTime(p.refund.processedAt)}</Row>}
                </Section>
              )}
            </div>
          );
        }}
      </AsyncContent>
    </Dialog>
  );
}
