import type { ActivityEntry, AdminBooking, AdminPayment } from '@/types';
import { Badge } from '@/components/ui/Badge';
import type { DataColumn } from '@/components/common/DataTable';
import { formatDate, formatPrice, formatSessionTime, formatTime } from '@/lib/format';
import { activityLabel, describeUserAgent } from '@/lib/adminInsights';
import { isJoinableMeetingUrl } from '@/lib/sessions';
import { adminBookingStatusMeta, paymentStatusMeta, refundStatusMeta } from '@/lib/status';
import { PersonCell, WhenCell, type PersonHref } from './AdminCells';

const PROVIDER_LABELS: Record<string, string> = { GOOGLE_MEET: 'Google Meet', JITSI: 'Jitsi' };
const providerLabel = (provider: string) => PROVIDER_LABELS[provider] ?? provider;

export function bookingColumns(href: PersonHref): DataColumn<AdminBooking>[] {
  return [
    {
      key: 'when',
      header: 'When',
      cell: (b) => (
        <>
          <p className="whitespace-nowrap">{formatDate(b.startsAt)}</p>
          <p className="text-xs text-ink-secondary">{formatSessionTime(b.startsAt, b.endsAt)}</p>
        </>
      ),
    },
    { key: 'student', header: 'Student', cell: (b) => <PersonCell id={b.studentId} name={b.studentName} email={b.studentEmail} href={href} /> },
    { key: 'mentor', header: 'Mentor', cell: (b) => <PersonCell id={b.mentorUserId} name={b.mentorName} email={b.mentorEmail} href={href} /> },
    {
      key: 'topic',
      header: 'Topic',
      cell: (b) => (
        <>
          <p>{b.topic}</p>
          {b.cancellationReason && <p className="text-xs text-ink-secondary">Reason: {b.cancellationReason}</p>}
        </>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (b) => <Badge tone={adminBookingStatusMeta[b.status].tone}>{adminBookingStatusMeta[b.status].label}</Badge>,
    },
    {
      key: 'price',
      header: 'Price',
      cell: (b) => (
        <>
          <p className="whitespace-nowrap tabular-nums">{b.price > 0 ? formatPrice(b.price) : 'Free'}</p>
          {b.paymentStatus && <p className="text-xs text-ink-secondary">{paymentStatusMeta[b.paymentStatus].label}</p>}
        </>
      ),
    },
    {
      key: 'meeting',
      header: 'Meeting',
      cell: (b) => (
        <>
          {isJoinableMeetingUrl(b.meetingUrl) ? (
            <a href={b.meetingUrl} target="_blank" rel="noopener noreferrer" className="block max-w-56 truncate text-xs text-ink underline">
              {b.meetingUrl}
            </a>
          ) : (
            b.meetingUrl && <p className="max-w-56 truncate text-xs text-ink-secondary">{b.meetingUrl}</p>
          )}
          {b.actualStart ? (
            <p className="text-xs text-ink-secondary">
              Started {formatTime(b.actualStart)}
              {b.actualEnd ? `, ended ${formatTime(b.actualEnd)}` : ''}
            </p>
          ) : (
            <p className="text-xs text-ink-muted">
              {b.meetingUrl ? 'Not started' : b.meetingProvider ? `${providerLabel(b.meetingProvider)} link, not started` : 'No link yet'}
            </p>
          )}
        </>
      ),
    },
  ];
}

export function paymentColumns(href: PersonHref): DataColumn<AdminPayment>[] {
  return [
    { key: 'when', header: 'Date', cell: (p) => <WhenCell iso={p.paidAt ?? p.createdAt} /> },
    { key: 'student', header: 'Student', cell: (p) => <PersonCell id={p.studentId} name={p.studentName} email={p.studentEmail} href={href} /> },
    { key: 'mentor', header: 'Mentor', cell: (p) => p.mentorName },
    { key: 'amount', header: 'Amount', cell: (p) => <span className="whitespace-nowrap tabular-nums">{formatPrice(p.amount)}</span> },
    {
      key: 'status',
      header: 'Status',
      cell: (p) => (
        <div className="flex flex-wrap gap-1">
          <Badge tone={paymentStatusMeta[p.status].tone}>{paymentStatusMeta[p.status].label}</Badge>
          {p.refund && <Badge tone={refundStatusMeta[p.refund.status].tone}>Refund: {refundStatusMeta[p.refund.status].label}</Badge>}
          {p.status === 'PAID' && (p.payout ? <Badge tone="info">Mentor paid</Badge> : <Badge tone="brand">Mentor payout due</Badge>)}
        </div>
      ),
    },
    {
      key: 'reference',
      header: 'Reference',
      cell: (p) => (
        <>
          <p className="text-xs">{p.provider}</p>
          <p className="break-all text-xs text-ink-secondary">{p.transactionId ?? 'No transaction yet'}</p>
        </>
      ),
    },
  ];
}

export function activityColumns(href: PersonHref, { showPerson = true } = {}): DataColumn<ActivityEntry>[] {
  const person: DataColumn<ActivityEntry>[] = showPerson
    ? [{ key: 'person', header: 'Person', cell: (a) => <PersonCell id={a.userId} name={a.userName} email={a.userEmail} role={a.role} href={href} /> }]
    : [];
  return [
    { key: 'when', header: 'When', cell: (a) => <WhenCell iso={a.createdAt} /> },
    ...person,
    { key: 'activity', header: 'Activity', cell: (a) => activityLabel(a.action) },
    {
      key: 'device',
      header: 'Device',
      cell: (a) => (
        <>
          <p className="text-xs">{describeUserAgent(a.userAgent) ?? 'Not recorded'}</p>
          {a.ip && <p className="text-xs text-ink-secondary">IP {a.ip}</p>}
        </>
      ),
    },
  ];
}
