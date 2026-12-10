import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Ban, CalendarX, ExternalLink, History, MessagesSquare, RotateCcw, Wallet } from 'lucide-react';
import type { AdminUserDetail } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { AsyncContent } from '@/components/common/AsyncContent';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { StatCard } from '@/components/common/StatCard';
import { AccountAccessDialog } from '@/components/admin/AccountAccessDialog';
import { ResultCount } from '@/components/admin/ResultCount';
import { activityColumns, bookingColumns, paymentColumns } from '@/components/admin/adminColumns';
import { useSetUserSuspended } from '@/data/admin';
import { useAdminActivity, useAdminBookings, useAdminPayments, useAdminUser } from '@/data/adminInsights';
import { ROLE_LABELS } from '@/config/options';
import { formatDate, formatDateTime, formatPrice, roundRating } from '@/lib/format';
import { isJoinableMeetingUrl } from '@/lib/sessions';
import { accountStatusMeta } from '@/lib/status';
import { paths } from '@/app/paths';

const verificationMeta = {
  PENDING: { label: 'Verification pending', tone: 'brand' },
  APPROVED: { label: 'Verified', tone: 'success' },
  REJECTED: { label: 'Verification rejected', tone: 'accent' },
} as const;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-ink">{children || <span className="text-ink-muted">Not given</span>}</dd>
    </div>
  );
}

function ProfileTab({ user }: { user: AdminUserDetail }) {
  return (
    <Card>
      <CardBody>
        {user.student && (
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="University">{user.student.university}</Field>
            <Field label="Faculty">{user.student.faculty}</Field>
            <Field label="Degree">{user.student.degree}</Field>
            <Field label="Academic year">{user.student.academicYear ? `Year ${user.student.academicYear}` : null}</Field>
            <div className="sm:col-span-2">
              <Field label="About">{user.student.bio}</Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Career interests">
                {user.student.interests.length > 0 && (
                  <span className="flex flex-wrap gap-1.5">
                    {user.student.interests.map((i) => <Badge key={i}>{i}</Badge>)}
                  </span>
                )}
              </Field>
            </div>
          </dl>
        )}
        {user.mentor && (
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Title">{user.mentor.title}</Field>
            <Field label="Organisation">{user.mentor.organization}</Field>
            <Field label="Field">{user.mentor.industry}</Field>
            <Field label="Experience">{`${user.mentor.experienceYears} ${user.mentor.experienceYears === 1 ? 'year' : 'years'}`}</Field>
            <Field label="Session price">{user.mentor.hourlyRate > 0 ? formatPrice(user.mentor.hourlyRate) : 'Free sessions'}</Field>
            <Field label="Rating">
              {user.mentor.ratingCount > 0 ? `${roundRating(user.mentor.rating)} / 5 from ${user.mentor.ratingCount} reviews` : 'No reviews yet'}
            </Field>
            <div className="sm:col-span-2">
              <Field label="Meeting link">
                {isJoinableMeetingUrl(user.mentor.meetingUrl) ? (
                  <a href={user.mentor.meetingUrl} target="_blank" rel="noopener noreferrer" className="text-ink underline">
                    {user.mentor.meetingUrl}
                  </a>
                ) : (
                  user.mentor.meetingUrl
                )}
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="About">{user.mentor.bio}</Field>
            </div>
          </dl>
        )}
        {!user.student && !user.mentor && (
          <p className="py-4 text-center text-sm text-ink-secondary">This account has not finished setting up a profile.</p>
        )}
      </CardBody>
    </Card>
  );
}

function SessionsTab({ userId }: { userId: string }) {
  const bookings = useAdminBookings({ range: '12m', userId });
  return (
    <AsyncContent query={bookings} loading={<ListSkeleton rows={3} rowClassName="h-16" />}>
      {({ items, total }) =>
        items.length === 0 ? (
          <EmptyState icon={CalendarX} title="No sessions in the last 12 months" />
        ) : (
          <>
            <ResultCount shown={items.length} total={total} noun="sessions in the last 12 months" />
            <DataTable caption="Sessions" columns={bookingColumns(paths.admin.user)} rows={items} rowKey={(b) => b.id} />
          </>
        )
      }
    </AsyncContent>
  );
}

function PaymentsTab({ userId }: { userId: string }) {
  const payments = useAdminPayments({ range: '12m', userId });
  return (
    <AsyncContent query={payments} loading={<ListSkeleton rows={3} rowClassName="h-16" />}>
      {({ items, total }) =>
        items.length === 0 ? (
          <EmptyState icon={Wallet} title="No payments in the last 12 months" />
        ) : (
          <>
            <ResultCount shown={items.length} total={total} noun="payments in the last 12 months" />
            <DataTable caption="Payments" columns={paymentColumns(undefined)} rows={items} rowKey={(p) => p.id} />
          </>
        )
      }
    </AsyncContent>
  );
}

function ActivityTab({ userId }: { userId: string }) {
  const activity = useAdminActivity({ range: '90d', userId });
  return (
    <AsyncContent query={activity} loading={<ListSkeleton rows={4} rowClassName="h-12" />}>
      {({ items, total }) =>
        items.length === 0 ? (
          <EmptyState icon={History} title="No activity in the last 90 days" />
        ) : (
          <>
            <ResultCount shown={items.length} total={total} noun="events in the last 90 days" />
            <DataTable caption="Activity" columns={activityColumns(undefined, { showPerson: false })} rows={items} rowKey={(a) => a.id} />
          </>
        )
      }
    </AsyncContent>
  );
}

// everything the platform knows about one student or mentor
export default function UserDetailPage() {
  const { id = '' } = useParams();
  const user = useAdminUser(id);
  const setSuspended = useSetUserSuspended();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to={paths.admin.users}><ArrowLeft /> All users</Link>
      </Button>

      <AsyncContent
        query={user}
        loading={
          <div className="space-y-4">
            <Skeleton className="h-36" />
            <Skeleton className="h-24" />
          </div>
        }
      >
        {(u) => {
          const status = accountStatusMeta[u.status];
          const amountLabel = u.role === 'MENTOR' ? 'Earned' : 'Paid';
          return (
            <>
              <Card>
                <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <Avatar name={u.name} src={u.avatarUrl} size="xl" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-display text-2xl font-bold text-ink">{u.name}</h1>
                      <Badge>{ROLE_LABELS[u.role]}</Badge>
                      <Badge tone={status.tone}>{status.label}</Badge>
                      {u.mentor && (
                        <Badge tone={verificationMeta[u.mentor.verificationStatus].tone}>{verificationMeta[u.mentor.verificationStatus].label}</Badge>
                      )}
                    </div>
                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <Field label="Email">{u.email}</Field>
                      <Field label="Phone">{u.phone}</Field>
                      <Field label="Joined">{formatDate(u.joinedAt)}</Field>
                      <Field label="Last sign-in">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}</Field>
                      <Field label="Sign-ins">{u.loginCount.toLocaleString('en-LK')}</Field>
                    </dl>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:flex-col">
                    {u.mentor?.verificationStatus === 'APPROVED' && (
                      <Button asChild variant="secondary" size="sm">
                        <Link to={paths.mentor(u.mentor.profileId)} target="_blank" rel="noopener noreferrer">
                          <ExternalLink /> Public profile
                        </Link>
                      </Button>
                    )}
                    <Button asChild variant="secondary" size="sm">
                      <Link to={paths.admin.userMessages(u.id)}><MessagesSquare /> Messages</Link>
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setConfirming(true)}>
                      {u.status === 'ACTIVE' ? <><Ban /> Suspend</> : <><RotateCcw /> Reactivate</>}
                    </Button>
                  </div>
                </CardBody>
              </Card>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <StatCard label="Sessions" value={u.stats.bookings} />
                <StatCard label="Completed" value={u.stats.completedSessions} />
                <StatCard label="Cancelled" value={u.stats.cancelledBookings} />
                <StatCard label="No-shows" value={u.stats.noShows} />
                <StatCard label={amountLabel} value={formatPrice(u.stats.amount)} className="col-span-2 lg:col-span-1" />
              </div>

              <Tabs defaultValue="profile">
                <TabsList>
                  <TabsTrigger value="profile">Profile</TabsTrigger>
                  <TabsTrigger value="sessions">Sessions</TabsTrigger>
                  {u.role === 'STUDENT' && <TabsTrigger value="payments">Payments</TabsTrigger>}
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                </TabsList>
                <TabsContent value="profile"><ProfileTab user={u} /></TabsContent>
                <TabsContent value="sessions"><SessionsTab userId={u.id} /></TabsContent>
                {u.role === 'STUDENT' && <TabsContent value="payments"><PaymentsTab userId={u.id} /></TabsContent>}
                <TabsContent value="activity"><ActivityTab userId={u.id} /></TabsContent>
              </Tabs>

              <AccountAccessDialog
                account={confirming ? u : null}
                loading={setSuspended.isPending}
                onClose={() => setConfirming(false)}
                onConfirm={() =>
                  setSuspended.mutate({ userId: u.id, suspended: u.status === 'ACTIVE' }, { onSuccess: () => setConfirming(false) })
                }
              />
            </>
          );
        }}
      </AsyncContent>
    </div>
  );
}
