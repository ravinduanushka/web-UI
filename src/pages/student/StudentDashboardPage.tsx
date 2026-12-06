import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Progress } from '@/components/ui/Progress';
import { Skeleton } from '@/components/ui/Skeleton';
import { AsyncContent } from '@/components/common/AsyncContent';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PersonRow } from '@/components/common/PersonRow';
import { RatingStars } from '@/components/common/RatingStars';
import { StatCard } from '@/components/common/StatCard';
import { JoinMeetingButton } from '@/components/booking/JoinMeetingButton';
import { SessionCard } from '@/components/booking/SessionCard';
import { useSession } from '@/auth/session';
import { useMeetingJoin } from '@/hooks/useMeetingJoin';
import { useGoals } from '@/data/goals';
import { useMentors, useSavedMentors } from '@/data/mentors';
import { useStudentSessions } from '@/data/sessions';
import { isUpcoming, sortByStart } from '@/lib/sessions';
import { firstName } from '@/lib/format';
import { EMPTY_FILTERS } from '@/lib/mentorFilters';
import { paths } from '@/app/paths';

// shows upcoming sessions, goals progress and recommended mentors
export default function StudentDashboardPage() {
  const user = useSession((s) => s.user);
  const sessions = useStudentSessions();
  const goals = useGoals();
  const mentors = useMentors(EMPTY_FILTERS);
  const saved = useSavedMentors();
  const meeting = useMeetingJoin();
  const upcoming = sessions.data?.filter(isUpcoming) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={<>Welcome back, <span className="text-coral">{firstName(user?.name ?? 'there')}</span></>}
        description={sessions.data && `You have ${upcoming.length} upcoming ${upcoming.length === 1 ? 'session' : 'sessions'}.`}
        actions={<Button asChild><Link to={paths.student.mentors}>Find a mentor <ArrowRight /></Link></Button>}
      />

      <AsyncContent query={sessions} loading={<Skeleton className="h-24" />}>
        {(list) => (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Upcoming sessions" value={upcoming.length} className="animate-card-down [animation-delay:0.04s]" />
            <StatCard label="Completed sessions" value={list.filter((s) => s.status === 'COMPLETED').length} className="animate-card-up [animation-delay:0.10s]" />
            <StatCard label="Active goals" value={goals.data?.length ?? '–'} className="animate-card-down [animation-delay:0.16s]" />
            <StatCard label="Saved mentors" value={saved.data?.length ?? '–'} className="animate-card-up [animation-delay:0.22s]" />
          </div>
        )}
      </AsyncContent>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section aria-labelledby="next-session">
            <h2 id="next-session" className="mb-3 text-lg font-semibold text-ink">Next session</h2>
            <AsyncContent query={sessions} loading={<ListSkeleton rows={1} rowClassName="h-28" />}>
              {(list) => {
                const next = sortByStart(list.filter(isUpcoming))[0];
                return next ? (
                  <SessionCard
                    session={next}
                    counterpart="mentor"
                    detailsHref={paths.student.session(next.id)}
                    actions={
                      <>
                        {meeting.canJoinNow(next) && (
                          <JoinMeetingButton size="sm" url={next.meetingUrl} onJoin={() => meeting.onJoin(next)}>Join session</JoinMeetingButton>
                        )}
                        <Button asChild size="sm" variant="secondary"><Link to={paths.student.session(next.id)}>View details</Link></Button>
                      </>
                    }
                  />
                ) : (
                  <Card className="p-6 text-sm text-ink-secondary">No upcoming sessions. Find a mentor to book your first one.</Card>
                );
              }}
            </AsyncContent>
          </section>

          <Card>
            <CardHeader
              title="Career goals"
              action={<Button asChild variant="ghost" size="sm" className="text-coral hover:text-coral-deep"><Link to={paths.student.goals}>Manage</Link></Button>}
            />
            <CardBody>
              <AsyncContent query={goals} loading={<ListSkeleton rows={3} rowClassName="h-8" />}>
                {(list) => list.length === 0 ? (
                  <p className="py-2 text-sm text-ink-secondary">No goals yet. Add one to track your progress.</p>
                ) : (
                  <div className="space-y-4">
                    {list.map((goal) => (
                      <div key={goal.id}>
                        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                          <p className="font-medium text-ink">{goal.title}</p>
                          <span className="text-xs text-ink-muted">{goal.progress}%</span>
                        </div>
                        <Progress value={goal.progress} label={goal.title} />
                      </div>
                    ))}
                  </div>
                )}
              </AsyncContent>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <section aria-labelledby="recommended-mentors">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="recommended-mentors" className="text-lg font-semibold text-ink">Recommended mentors</h2>
              <Button asChild variant="ghost" size="sm" className="text-coral hover:text-coral-deep"><Link to={paths.student.mentors}>See all</Link></Button>
            </div>
            <Card className="p-4">
              <AsyncContent query={mentors} loading={<ListSkeleton rows={3} rowClassName="h-14" />}>
                {(list) => (
                  <div className="space-y-2">
                    {list.slice(0, 3).map((mentor) => (
                      <Link key={mentor.id} to={paths.student.mentor(mentor.id)} className="block rounded-xl transition-colors hover:bg-surface-subtle">
                        <PersonRow name={mentor.name} avatarUrl={mentor.avatarUrl} detail={<RatingStars rating={mentor.rating} />} className="border-0" />
                      </Link>
                    ))}
                  </div>
                )}
              </AsyncContent>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
