import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { AsyncContent } from '@/components/common/AsyncContent';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { useAdminPayment } from '@/data/adminInsights';
import { formatDate, formatPrice, formatSessionTime, formatTime } from '@/lib/format';
import { adminBookingStatusMeta, paymentStatusMeta, refundStatusMeta } from '@/lib/status';
import { paths } from '@/app/paths';

interface PaymentDetailDialogProps {
  paymentId: string | null;
  onClose: () => void;
}

const dateTime = (iso: string) => `${formatDate(iso)} · ${formatTime(iso)}`;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line p-4">
      <h3 className="mb-3 text-sm font-semibold text-ink">{title}</h3>
      <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-3 gap-y-2 text-sm">{children}</dl>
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
