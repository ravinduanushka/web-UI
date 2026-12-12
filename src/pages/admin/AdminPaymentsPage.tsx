import { useState } from 'react';
import { format } from 'date-fns';
import { Check, Eye, ReceiptText, Undo2, Wallet, X } from 'lucide-react';
import type { AdminPayment, AdminRange, AdminRefund, ManagedUser } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { AsyncContent } from '@/components/common/AsyncContent';
import { DataTable, type DataColumn } from '@/components/common/DataTable';
import { DownloadCsvButton } from '@/components/common/DownloadCsvButton';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ReasonDialog } from '@/components/booking/ReasonDialog';
import { RangeSelect } from '@/components/admin/RangeSelect';
import { ResultCount } from '@/components/admin/ResultCount';
import { paymentColumns } from '@/components/admin/adminColumns';
import { PaymentDetailDialog } from '@/components/admin/PaymentDetailDialog';
import { useManagedUsers } from '@/data/admin';
import { useAdminPayments, useAdminRefunds, useDecideRefund } from '@/data/adminInsights';
import { isFeatureOn } from '@/config/features';
import { formatDate, formatPrice } from '@/lib/format';
import { toCsv } from '@/lib/adminInsights';
import { paymentCsv, refundCsv } from '@/lib/adminCsv';
import { paymentStatusMeta, refundStatusMeta } from '@/lib/status';
import { paths } from '@/app/paths';

type NamedRefund = AdminRefund & { studentName: string; studentEmail: string };

const REFUND_FILTERS = [
  { value: 'PENDING', label: 'Waiting for review' },
  { value: 'ALL', label: 'All refunds' },
  ...Object.entries(refundStatusMeta)
    .filter(([value]) => value !== 'PENDING')
    .map(([value, meta]) => ({ value, label: meta.label })),
];

const PAYMENT_FILTERS = [
  { value: 'ALL', label: 'Any status' },
  ...Object.entries(paymentStatusMeta).map(([value, meta]) => ({ value, label: meta.label })),
];

const named = (refunds: AdminRefund[], users: ManagedUser[] | undefined): NamedRefund[] => {
  const byId = new Map((users ?? []).map((u) => [u.id, u]));
  return refunds.map((r) => ({ ...r, studentName: byId.get(r.studentId)?.name ?? 'Student', studentEmail: byId.get(r.studentId)?.email ?? '' }));
};

function RefundRequests() {
  const refunds = useAdminRefunds();
  const users = useManagedUsers();
  const decide = useDecideRefund();
  const [filter, setFilter] = useState('PENDING');
  const [deciding, setDeciding] = useState<{ refund: NamedRefund; approve: boolean } | null>(null);

  const columns: DataColumn<NamedRefund>[] = [
    { key: 'requested', header: 'Requested', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.createdAt)}</span> },
    {
      key: 'student',
      header: 'Student',
      cell: (r) => (
        <>
          <p className="font-medium">{r.studentName}</p>
          {r.studentEmail && <p className="break-all text-xs text-ink-secondary">{r.studentEmail}</p>}
        </>
      ),
    },
    { key: 'amount', header: 'Amount', cell: (r) => <span className="whitespace-nowrap tabular-nums">{formatPrice(r.amount)}</span> },
    {
      key: 'reason',
      header: 'Reason',
      cell: (r) => (
        <>
          <p>{r.reason ?? 'No reason given'}</p>
          {r.adminNote && <p className="text-xs text-ink-secondary">Admin note: {r.adminNote}</p>}
        </>
      ),
    },
    { key: 'status', header: 'Status', cell: (r) => <Badge tone={refundStatusMeta[r.status].tone}>{refundStatusMeta[r.status].label}</Badge> },
    {
      key: 'actions',
      header: 'Actions',
      cell: (r) =>
        r.status === 'PENDING' ? (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setDeciding({ refund: r, approve: true })}><Check /> Approve</Button>
            <Button size="sm" variant="secondary" onClick={() => setDeciding({ refund: r, approve: false })}><X /> Reject</Button>
          </div>
        ) : (
          <span className="text-xs text-ink-muted">{r.processedAt ? `Done ${formatDate(r.processedAt)}` : 'Done'}</span>
        ),
    },
  ];

  function close() {
    setDeciding(null);
    decide.reset();
  }

  return (
    <AsyncContent query={refunds} loading={<ListSkeleton rows={3} rowClassName="h-16" />}>
      {(all) => {
        const list = named(all, users.data).filter((r) => filter === 'ALL' || r.status === filter);
        return (
          <>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Select aria-label="Filter refunds" placeholder="Status" options={REFUND_FILTERS} value={filter} onValueChange={setFilter} className="sm:w-52" />
              <DownloadCsvButton
                fileName={`refunds-${format(new Date(), 'yyyy-MM-dd')}`}
                buildCsv={() => toCsv(refundCsv, list)}
                disabled={list.length === 0}
              />
            </div>
            {list.length === 0 ? (
              <EmptyState icon={Undo2} title={filter === 'PENDING' ? 'No refunds waiting' : 'No refunds here'} description="Refund requests from students appear here." />
            ) : (
              <DataTable caption="Refund requests" columns={columns} rows={list} rowKey={(r) => r.id} />
            )}

            {deciding && (
              <ReasonDialog
                title={deciding.approve ? `Refund ${formatPrice(deciding.refund.amount)} to ${deciding.refund.studentName}?` : 'Reject this refund?'}
                description={
                  deciding.approve
                    ? 'The payment is marked refunded and the student gets a notification and an email. The money is not sent automatically, so also refund it in the PayHere merchant portal.'
                    : 'The student gets a notification and an email. They see the reason you write here.'
                }
                reasonLabel={deciding.approve ? 'Note for the record (optional)' : 'Reason (optional)'}
                confirmLabel={deciding.approve ? 'Approve refund' : 'Reject refund'}
                cancelLabel="Cancel"
                loading={decide.isPending}
                error={decide.error?.message}
                onClose={close}
                onConfirm={(note) => decide.mutate({ refundId: deciding.refund.id, approve: deciding.approve, note }, { onSuccess: close })}
              />
            )}
          </>
        );
      }}
    </AsyncContent>
  );
}

function AllPayments() {
  const [range, setRange] = useState<AdminRange>('30d');
  const [status, setStatus] = useState('ALL');
  const payments = useAdminPayments({ range, status });
  const [openId, setOpenId] = useState<string | null>(null);

  const columns: DataColumn<AdminPayment>[] = [
    ...paymentColumns(paths.admin.user),
    {
      key: 'details',
      header: 'Details',
      cell: (p) => (
        <Button size="sm" variant="secondary" onClick={() => setOpenId(p.id)} aria-label={`Open payment details for ${p.studentName}`}>
          <Eye /> View
        </Button>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select aria-label="Filter payments" placeholder="Status" options={PAYMENT_FILTERS} value={status} onValueChange={setStatus} className="sm:w-48" />
        <RangeSelect value={range} onChange={setRange} />
        <div className="sm:ml-auto">
          <DownloadCsvButton
            fileName={`payments-${range}-${format(new Date(), 'yyyy-MM-dd')}`}
            buildCsv={() => toCsv(paymentCsv, payments.data?.items ?? [])}
            disabled={!payments.data?.items.length}
          />
        </div>
      </div>

      <AsyncContent query={payments} loading={<ListSkeleton rows={5} rowClassName="h-16" />}>
        {({ items, total }) => {
          if (items.length === 0) return <EmptyState icon={ReceiptText} title="No payments in this range" />;
          const sum = (pick: (s: string) => boolean) => items.filter((p) => pick(p.status)).reduce((t, p) => t + p.amount, 0);
          const platformFees = items.filter((p) => p.status === 'PAID').reduce((t, p) => t + p.platformFee, 0);
          const owed = items.filter((p) => p.status === 'PAID' && !p.payout).reduce((t, p) => t + p.mentorEarning, 0);
          return (
            <>
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                <StatCard label="Received" value={formatPrice(sum((s) => s === 'PAID'))} />
                <StatCard label="Platform earnings" value={formatPrice(platformFees)} hint="LKR 500 per paid session" />
                <StatCard label="Owed to mentors" value={formatPrice(owed)} hint="Paid sessions not yet sent" />
                <StatCard label="Refunded" value={formatPrice(sum((s) => s === 'REFUNDED'))} />
                <StatCard label="Failed payments" value={items.filter((p) => p.status === 'FAILED').length} />
              </div>
              <ResultCount shown={items.length} total={total} noun="payments" />
              <DataTable caption="Payments" columns={columns} rows={items} rowKey={(p) => p.id} />
            </>
          );
        }}
      </AsyncContent>

      <PaymentDetailDialog paymentId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

// refund decisions today, and every payment once the admin payments api is live
export default function AdminPaymentsPage() {
  const allPayments = isFeatureOn('adminConsole');
  return (
    <div>
      <PageHeader eyebrow="Admin" title="Payments" description="Review refund requests and follow the money" />
      <Tabs defaultValue="refunds">
        <TabsList>
          <TabsTrigger value="refunds"><Undo2 className="size-4" aria-hidden /> Refund requests</TabsTrigger>
          {allPayments && <TabsTrigger value="payments"><Wallet className="size-4" aria-hidden /> All payments</TabsTrigger>}
        </TabsList>
        <TabsContent value="refunds"><RefundRequests /></TabsContent>
        {allPayments && <TabsContent value="payments"><AllPayments /></TabsContent>}
      </Tabs>
    </div>
  );
}
