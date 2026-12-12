import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ReceiptText } from 'lucide-react';
import type { MentorPayment } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { AsyncContent } from '@/components/common/AsyncContent';
import { DataTable, type DataColumn } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { WhenCell } from '@/components/admin/AdminCells';
import { useMentorPayments, useMentorPaymentSummary, useMyBankAccount } from '@/data/mentorPayments';
import { formatDate, formatPrice, formatSessionTime } from '@/lib/format';
import { paymentStatusMeta, refundStatusMeta } from '@/lib/status';
import { paths } from '@/app/paths';

const FILTERS = [
  { value: 'PAID', label: 'Paid' },
  { value: 'ALL', label: 'Any status' },
  ...Object.entries(paymentStatusMeta)
    .filter(([value]) => value !== 'PAID')
    .map(([value, meta]) => ({ value, label: meta.label })),
];

// fee and earning are real money only once the student has paid
const money = (p: MentorPayment, amount: number) => (p.status === 'PAID' ? formatPrice(amount) : '—');

const columns: DataColumn<MentorPayment>[] = [
  { key: 'when', header: 'Date', cell: (p) => <WhenCell iso={p.paidAt ?? p.createdAt} /> },
  {
    key: 'student',
    header: 'Student',
    cell: (p) => (
      <>
        <p className="font-medium">{p.student.name}</p>
        {p.student.email && <p className="break-all text-xs text-ink-secondary">{p.student.email}</p>}
      </>
    ),
  },
  {
    key: 'session',
    header: 'Session',
    cell: (p) =>
      p.session ? (
        <>
          <p>{p.session.topic}</p>
          <p className="text-xs text-ink-secondary">{formatSessionTime(p.session.startsAt, p.session.endsAt)}</p>
        </>
      ) : (
        <span className="text-ink-muted">—</span>
      ),
  },
  { key: 'paid', header: 'Student paid', cell: (p) => <span className="whitespace-nowrap tabular-nums">{formatPrice(p.amount)}</span> },
  { key: 'fee', header: 'Platform fee', cell: (p) => <span className="whitespace-nowrap tabular-nums text-ink-secondary">{money(p, p.platformFee)}</span> },
  {
    key: 'earning',
    header: 'Your earning',
    cell: (p) => <span className="whitespace-nowrap font-semibold tabular-nums">{money(p, p.mentorEarning)}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    cell: (p) => (
      <div className="flex flex-wrap gap-1">
        <Badge tone={paymentStatusMeta[p.status].tone}>{paymentStatusMeta[p.status].label}</Badge>
        {p.refund && <Badge tone={refundStatusMeta[p.refund.status].tone}>Refund: {refundStatusMeta[p.refund.status].label}</Badge>}
      </div>
    ),
  },
  {
    key: 'payout',
    header: 'Paid to you',
    cell: (p) =>
      p.payout ? (
        <>
          <p className="whitespace-nowrap font-medium text-success">{formatDate(p.payout.paidAt)}</p>
          <p className="break-all text-xs text-ink-secondary">Ref {p.payout.reference}</p>
        </>
      ) : p.status === 'PAID' ? (
        <Badge tone="brand">Pending</Badge>
      ) : (
        <span className="text-ink-muted">—</span>
      ),
  },
  {
    key: 'reference',
    header: 'Reference',
    cell: (p) => (
      <>
        <p className="text-xs">{p.provider}</p>
        <p className="break-all text-xs text-ink-secondary">{p.transactionId ?? p.orderId ?? 'No transaction yet'}</p>
      </>
    ),
  },
];

function Summary() {
  const summary = useMentorPaymentSummary();
  return (
    <AsyncContent query={summary} loading={<ListSkeleton rows={1} rowClassName="h-28" className="mb-6" />}>
      {(s) => (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Your earnings" value={formatPrice(s.totalEarnings)} hint={`From ${s.paidCount} paid session${s.paidCount === 1 ? '' : 's'}`} />
          <StatCard label="Paid to you" value={formatPrice(s.paidOut)} hint="Sent to your bank account" />
          <StatCard label="Pending payout" value={formatPrice(s.pendingPayout)} hint="MentorConnect will send this" />
          <StatCard label="Platform fees" value={formatPrice(s.platformFees)} hint={`${formatPrice(s.platformFeePerSession)} per paid session`} />
        </div>
      )}
    </AsyncContent>
  );
}

// earnings can only be sent once the mentor has added a bank account
function BankAccountNotice() {
  const account = useMyBankAccount();
  if (account.isPending || account.error || account.data) return null;
  return (
    <p role="alert" className="mb-6 flex flex-wrap items-center gap-2 rounded-xl bg-accent-soft p-3 text-sm font-medium text-accent">
      <AlertCircle className="size-4 shrink-0" aria-hidden />
      Add your bank details so MentorConnect can send you your earnings.
      <Link to={paths.mentorArea.bankAccount} className="underline underline-offset-2">Add bank details</Link>
    </p>
  );
}

// money students paid for the mentor's sessions and the mentor's share of it
export default function MentorPaymentsPage() {
  const payments = useMentorPayments();
  const [filter, setFilter] = useState('PAID');

  return (
    <div>
      <PageHeader
        eyebrow="Payments"
        title="Payments"
        description="Payments from students who booked you. MentorConnect keeps LKR 500 of each paid session; the rest is your earning."
      />
      <BankAccountNotice />
      <Summary />

      <div className="mb-4">
        <Select aria-label="Filter payments" placeholder="Status" options={FILTERS} value={filter} onValueChange={setFilter} className="sm:w-52" />
      </div>

      <AsyncContent query={payments} loading={<ListSkeleton rows={4} rowClassName="h-16" />}>
        {(all) => {
          const list = all.filter((p) => filter === 'ALL' || p.status === filter);
          if (list.length === 0) {
            return (
              <EmptyState
                icon={ReceiptText}
                title={filter === 'PAID' ? 'No paid sessions yet' : 'No payments here'}
                description="When a student pays for a session with you, it appears here."
              />
            );
          }
          return <DataTable caption="Payments from students" columns={columns} rows={list} rowKey={(p) => p.id} />;
        }}
      </AsyncContent>
    </div>
  );
}
