import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { AsyncContent } from '@/components/common/AsyncContent';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PersonRow } from '@/components/common/PersonRow';
import { StatCard } from '@/components/common/StatCard';
import { JoinMeetingButton } from '@/components/booking/JoinMeetingButton';
import { MissingMeetingLinkAlert } from '@/components/mentor/MissingMeetingLinkAlert';
import { VerificationCard } from '@/components/mentor/VerificationCard';
import { useSession } from '@/auth/session';
import { useMeetingJoin } from '@/hooks/useMeetingJoin';
import { isFeatureOn } from '@/config/features';
import { useMyMeetingLink, useMyMentorProfile, useMyVerifications, useSubmitVerification } from '@/data/mentors';
import { useBookingRequests, useMentorSessions, useRespondToRequest } from '@/data/sessions';
import { firstName, formatDate, formatSessionTime, formatTime } from '@/lib/format';
import { awaitsCompletion, awaitsPayment, hasEnded, isUpcoming, needsMentorAnswer, mentoredStudents, sortByStart } from '@/lib/sessions';
import { paths } from '@/app/paths';

// shows todays sessions and pending booking requests
export default function MentorDashboardPage() {
  const user = useSession((s) => s.user);
  const sessions = useMentorSessions();
  const requests = useBookingRequests();
  const respond = useRespondToRequest();
  const profile = useMyMentorProfile();
  const verifications = useMyVerifications();
  const submitVerification = useSubmitVerification();
  const meeting = useMeetingJoin();
  const meetingLink = useMyMeetingLink(isFeatureOn('mentorMeetingLink'));
  const upcoming = sessions.data?.filter((s) => isUpcoming(s) && !hasEnded(s, meeting.now));
  const toComplete = isFeatureOn('mentorCompletion') ? sortByStart(sessions.data?.filter((s) => awaitsCompletion(s, meeting.now)) ?? []) : [];
  const toAnswer = requests.data?.filter(needsMentorAnswer).length;
  const rating = profile.data && (profile.data.reviewCount > 0 ? profile.data.rating.toFixed(1) : 'No reviews');
  const needsVerification = profile.data && profile.data.verificationStatus !== 'APPROVED' && verifications.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={<>Good to see you, <span className="text-coral">{firstName(user?.name ?? 'there')}</span></>}
        description={upcoming && `You have ${upcoming.length} upcoming ${upcoming.length === 1 ? 'session' : 'sessions'}.`}
        actions={<Button asChild><Link to={paths.mentorArea.availability}>Manage availability <ArrowRight /></Link></Button>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Upcoming sessions" value={upcoming?.length ?? '–'} className="animate-card-down [animation-delay:0.04s]" />
        <StatCard label="Pending requests" value={toAnswer ?? '–'} className="animate-card-up [animation-delay:0.10s]" />
        <StatCard label="Students mentored" value={sessions.data ? mentoredStudents(sessions.data).length : '–'} className="animate-card-down [animation-delay:0.16s]" />
        <StatCard label="Average rating" value={rating ?? '–'} className="animate-card-up [animation-delay:0.22s]" />
      </div>

      {meetingLink.data && !meetingLink.data.url && <MissingMeetingLinkAlert settingsPath={paths.mentorArea.meetingLink} />}

      {toComplete.length > 0 && (
        <Card>
          <CardHeader title="Mark as done" action={<Badge tone="brand">{toComplete.length} waiting</Badge>} />
          <CardBody className="space-y-3">
            <p className="text-sm text-ink-secondary">These sessions have ended. Mark each one as done and add notes for the student.</p>
            {toComplete.map((s) => (
              <PersonRow
                key={s.id}
                name={s.studentName}
                detail={`${s.topic} · ${formatSessionTime(s.startsAt, s.endsAt)}`}
                actions={<Button asChild size="sm"><Link to={paths.mentorArea.session(s.id)}>Mark as done</Link></Button>}
              />
            ))}
          </CardBody>
        </Card>
      )}

      {needsVerification && (
        <VerificationCard
          latest={verifications.data?.[0]}
          uploading={submitVerification.isPending}
          error={submitVerification.error?.message}
          onUpload={(file) => submitVerification.mutate(file)}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Upcoming sessions"
            action={<Button asChild variant="ghost" size="sm" className="text-coral hover:text-coral-deep"><Link to={paths.mentorArea.sessions}>See all</Link></Button>}
          />
          <CardBody>
            <AsyncContent query={sessions} loading={<ListSkeleton rows={2} rowClassName="h-16" />}>
              {(all) => {
                const list = sortByStart(all.filter((s) => s.status === 'CONFIRMED' && !hasEnded(s, meeting.now)));
                return list.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-secondary">No upcoming sessions.</p>
                ) : (
                  <div className="space-y-3">
                    {list.map((s) => (
                      <PersonRow
                        key={s.id}
                        name={s.studentName}
                        detail={`${s.topic} · ${formatDate(s.startsAt)} · ${formatTime(s.startsAt)}`}
                        actions={
                          <>
                            {meeting.canJoinNow(s) && (
                              <JoinMeetingButton size="sm" url={s.meetingUrl} onJoin={() => meeting.onJoin(s)}>Join</JoinMeetingButton>
                            )}
                            <Button asChild size="sm" variant="secondary"><Link to={paths.mentorArea.session(s.id)}>Details</Link></Button>
                          </>
                        }
                      />
                    ))}
                  </div>
                );
              }}
            </AsyncContent>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Booking requests"
            action={!!toAnswer && <Badge tone="brand">{toAnswer} to answer</Badge>}
          />
          <CardBody>
            <AsyncContent query={requests} loading={<ListSkeleton rows={1} rowClassName="h-16" />}>
              {(list) =>
                list.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-secondary">No pending requests.</p>
                ) : (
                  <div className="space-y-3">
                    {list.map((r) => {
                      const busy = respond.isPending && respond.variables?.requestId === r.id;
                      return (
                        <PersonRow
                          key={r.id}
                          name={r.studentName}
                          detail={`${r.topic} · ${formatSessionTime(r.startsAt, r.endsAt)}`}
                          actions={
                            awaitsPayment(r) ? (
                              <span className="text-xs text-ink-secondary">Waiting for payment, confirms on its own</span>
                            ) : (
                              <>
                                <Button size="sm" variant="secondary" disabled={busy} onClick={() => respond.mutate({ requestId: r.id, accept: false })}>Decline</Button>
                                <Button size="sm" loading={busy && respond.variables?.accept} disabled={busy} onClick={() => respond.mutate({ requestId: r.id, accept: true })}>Accept</Button>
                              </>
                            )
                          }
                        />
                      );
                    })}
                  </div>
                )
              }
            </AsyncContent>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
