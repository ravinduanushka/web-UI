import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Flag, ShieldCheck, Users, Wallet } from 'lucide-react';
import type { AdminAnalytics, AdminRange, AnalyticsPoint } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AsyncContent } from '@/components/common/AsyncContent';
import { DataTable } from '@/components/common/DataTable';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PersonRow } from '@/components/common/PersonRow';
import { StatCard } from '@/components/common/StatCard';
import { BarChart } from '@/components/admin/BarChart';
import { BreakdownList } from '@/components/admin/BreakdownList';
import { RangeSelect } from '@/components/admin/RangeSelect';
import { useAdminStats, useMentorApplications, useReports } from '@/data/admin';
import { useAdminAnalytics, useAdminRefunds } from '@/data/adminInsights';
import { isFeatureOn } from '@/config/features';
import { formatPrice, roundRating } from '@/lib/format';
import { percentOf, periodLabel } from '@/lib/adminInsights';
import { refundStatusMeta, reportStatusMeta } from '@/lib/status';
import { paths } from '@/app/paths';

const count = (n: number) => n.toLocaleString('en-LK');

function trend(a: AdminAnalytics, pick: (p: AnalyticsPoint) => number) {
  return a.series.map((p) => ({ label: periodLabel(p.period, a.interval), value: pick(p) }));
}

function Analytics({ range }: { range: AdminRange }) {
  const analytics = useAdminAnalytics(range);
  return (
    <AsyncContent
      query={analytics}
      loading={
        <div className="space-y-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-72" />
        </div>
      }
    >
      {(a) => {
        const t = a.totals;
        const completion = percentOf(t.completedSessions, t.bookings);
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Students" value={count(t.students)} hint={`${count(t.suspendedUsers)} suspended accounts`} />
              <StatCard label="Mentors" value={count(t.approvedMentors)} hint={`of ${count(t.mentors)}, ${count(t.pendingVerifications)} waiting`} />
              <StatCard label="Sessions booked" value={count(t.bookings)} hint={completion === null ? 'None in this range' : `${completion}% completed`} />
              <StatCard label="Revenue" value={formatPrice(t.revenue)} hint={`${formatPrice(t.refunded)} refunded`} />
              <StatCard label="Active users" value={count(t.activeUsers)} hint={`${count(t.logins)} sign-ins`} />
              <StatCard label="No-shows" value={count(t.noShows)} hint={`${count(t.cancelledBookings)} cancelled`} />
              <StatCard label="Refunds waiting" value={count(t.pendingRefunds)} />
              <StatCard label="Average rating" value={t.averageRating === null ? 'No reviews' : `${roundRating(t.averageRating)} / 5`} />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="New sign-ups" />
                <CardBody>
                  <BarChart title="New sign-ups" points={trend(a, (p) => p.newStudents + p.newMentors)} formatValue={count} />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Sessions booked" />
                <CardBody>
                  <BarChart title="Sessions booked" points={trend(a, (p) => p.bookings)} formatValue={count} />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Revenue" />
                <CardBody>
                  <BarChart title="Revenue" points={trend(a, (p) => p.revenue)} formatValue={formatPrice} />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Sign-ins" />
                <CardBody>
                  <BarChart title="Sign-ins" points={trend(a, (p) => p.logins)} formatValue={count} />
                </CardBody>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr]">
              <Card>
                <CardHeader title="How sessions ended" />
                <CardBody>
                  <BreakdownList
                    items={[
                      { label: 'Completed', value: t.completedSessions },
                      { label: 'Cancelled or declined', value: t.cancelledBookings },
                      { label: 'No show', value: t.noShows },
                      { label: 'Still upcoming or waiting', value: Math.max(0, t.bookings - t.completedSessions - t.cancelledBookings - t.noShows) },
                    ]}
                  />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Top mentors" />
                <CardBody>
                  {a.topMentors.length === 0 ? (
                    <p className="py-6 text-center text-sm text-ink-secondary">No completed sessions in this range.</p>
                  ) : (
                    <DataTable
                      caption="Top mentors by completed sessions"
                      rows={a.topMentors}
                      rowKey={(m) => m.mentorId}
                      className="border-0"
                      columns={[
                        {
                          key: 'name',
                          header: 'Mentor',
                          cell: (m) => <Link to={paths.admin.user(m.userId)} className="font-medium text-ink hover:underline">{m.name}</Link>,
                        },
                        { key: 'sessions', header: 'Sessions', cell: (m) => count(m.completedSessions) },
                        { key: 'revenue', header: 'Revenue', cell: (m) => formatPrice(m.revenue) },
                        { key: 'rating', header: 'Rating', cell: (m) => (m.ratingCount ? `${roundRating(m.rating)} (${m.ratingCount})` : 'No reviews') },
                      ]}
                    />
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        );
      }}
    </AsyncContent>
  );
}

// platform metrics, trends and the queues that need admin action
export default function AdminDashboardPage() {
  const insights = isFeatureOn('adminConsole');
  const [range, setRange] = useState<AdminRange>('30d');
  const stats = useAdminStats();
  const applications = useMentorApplications();
  const reports = useReports();
  const refunds = useAdminRefunds();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Platform overview"
        description="Monitor activity and act on pending items"
        actions={insights && <RangeSelect value={range} onChange={setRange} />}
      />

      <AsyncContent query={stats} loading={<Skeleton className="h-24" />}>
        {(s) => (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total users" value={s.users} icon={Users} />
            <StatCard label="Active mentors" value={s.mentors} icon={ShieldCheck} />
            <StatCard label="Total bookings" value={s.bookings} icon={CalendarCheck} />
            <StatCard label="Revenue (all time)" value={s.revenue} icon={Wallet} />
          </div>
        )}
      </AsyncContent>

      {insights && <Analytics range={range} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Pending verifications"
            action={<Button asChild variant="ghost" size="sm"><Link to={paths.admin.verification}>Review all</Link></Button>}
          />
          <CardBody>
            <AsyncContent query={applications} loading={<ListSkeleton rows={2} rowClassName="h-16" />}>
              {(list) =>
                list.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-secondary">No applications waiting.</p>
                ) : (
                  <div className="space-y-3">
                    {list.map((a) => (
                      <PersonRow key={a.id} name={a.name} detail={`${a.organization} · Submitted ${a.submittedAt}`} />
                    ))}
                  </div>
                )
              }
            </AsyncContent>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Refund requests"
            action={<Button asChild variant="ghost" size="sm"><Link to={paths.admin.payments}>Review all</Link></Button>}
          />
          <CardBody>
            <AsyncContent query={refunds} loading={<ListSkeleton rows={2} rowClassName="h-16" />}>
              {(all) => {
                const waiting = all.filter((r) => r.status === 'PENDING');
                return waiting.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-secondary">No refunds waiting.</p>
                ) : (
                  <div className="space-y-3">
                    {waiting.slice(0, 5).map((r) => (
                      <div key={r.id} className="rounded-xl border border-line p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-ink">{formatPrice(r.amount)}</p>
                          <Badge tone={refundStatusMeta[r.status].tone}>{refundStatusMeta[r.status].label}</Badge>
                        </div>
                        {r.reason && <p className="mt-0.5 line-clamp-2 text-xs text-ink-secondary">{r.reason}</p>}
                      </div>
                    ))}
                  </div>
                );
              }}
            </AsyncContent>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={<><Flag className="size-4 text-ink-secondary" aria-hidden /> Open reports</>}
            action={<Button asChild variant="ghost" size="sm"><Link to={paths.admin.reports}>Review all</Link></Button>}
          />
          <CardBody>
            <AsyncContent query={reports} loading={<ListSkeleton rows={2} rowClassName="h-16" />}>
              {(all) => {
                const list = all.filter((r) => r.status === 'OPEN' || r.status === 'UNDER_REVIEW');
                return list.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-secondary">No open reports.</p>
                ) : (
                  <div className="space-y-3">
                    {list.map((r) => (
                      <div key={r.id} className="rounded-xl border border-line p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-ink">{r.type}</p>
                          <Badge tone={reportStatusMeta[r.status].tone}>{reportStatusMeta[r.status].label}</Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-ink-secondary">By {r.reporter} against {r.reportedUser}</p>
                      </div>
                    ))}
                  </div>
                );
              }}
            </AsyncContent>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
