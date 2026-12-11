import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCircle2, Flag, Handshake, Search, X } from 'lucide-react';
import type { Mentorship, MentorshipStatus } from '@/types';
import { Button } from '@/components/ui/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { AsyncContent } from '@/components/common/AsyncContent';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { MentorshipCard } from '@/components/mentorship/MentorshipCard';
import {
  useAcceptMentorship,
  useCancelMentorship,
  useCompleteMentorship,
  useDeclineMentorship,
  useMentorships,
} from '@/data/mentorships';
import { paths } from '@/app/paths';

type ViewerRole = 'STUDENT' | 'MENTOR';
type Action = 'accept' | 'decline' | 'withdraw' | 'complete' | 'end';

const TABS: { key: string; label: string; statuses: MentorshipStatus[] }[] = [
  { key: 'requests', label: 'Requests', statuses: ['PENDING'] },
  { key: 'active', label: 'Active', statuses: ['ACTIVE'] },
  { key: 'past', label: 'Past', statuses: ['COMPLETED', 'CANCELLED', 'DECLINED'] },
];

// long term programs: students request, mentors accept or decline, either side can end an active one
export default function MentorshipsPage({ role }: { role: ViewerRole }) {
  const mentorships = useMentorships();
  const accept = useAcceptMentorship();
  const decline = useDeclineMentorship();
  const cancel = useCancelMentorship();
  const complete = useCompleteMentorship();
  const [open, setOpen] = useState<{ action: Action; mentorship: Mentorship } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const student = role === 'STUDENT';
  const counterpart = student ? 'mentor' : 'student';

  function start(action: Action, mentorship: Mentorship) {
    [accept, decline, cancel, complete].forEach((m) => m.reset());
    setNotice(null);
    setOpen({ action, mentorship });
  }

  const finish = (message: string) => () => {
    setOpen(null);
    setNotice(message);
  };

  function actions(m: Mentorship) {
    if (m.status === 'PENDING') {
      return student ? (
        <Button size="sm" variant="secondary" onClick={() => start('withdraw', m)}><X /> Cancel request</Button>
      ) : (
        <>
          <Button size="sm" onClick={() => start('accept', m)}><Check /> Accept</Button>
          <Button size="sm" variant="secondary" onClick={() => start('decline', m)}><X /> Decline</Button>
        </>
      );
    }
    if (m.status === 'ACTIVE') {
      return (
        <>
          {!student && <Button size="sm" onClick={() => start('complete', m)}><Flag /> Mark completed</Button>}
          <Button size="sm" variant="ghost" onClick={() => start('end', m)}>End mentorship</Button>
        </>
      );
    }
    return null;
  }

  const other = (m: Mentorship) => (student ? m.mentorName : m.studentName);

  // one confirm dialog for every action
  const dialogs: Record<Action, { title: string; description: (m: Mentorship) => string; confirmLabel: string; danger?: boolean; run: (id: string) => void; pending: boolean; error: Error | null }> = {
    accept: {
      title: 'Accept this request?',
      description: (m) => `${m.studentName} is notified and the mentorship becomes active.`,
      confirmLabel: 'Accept',
      run: (id) => accept.mutate(id, { onSuccess: finish('Request accepted.') }),
      pending: accept.isPending,
      error: accept.error,
    },
    decline: {
      title: 'Decline this request?',
      description: (m) => `${m.studentName} is notified.`,
      confirmLabel: 'Decline request',
      danger: true,
      run: (id) => decline.mutate(id, { onSuccess: finish('Request declined.') }),
      pending: decline.isPending,
      error: decline.error,
    },
    withdraw: {
      title: 'Cancel this request?',
      description: (m) => `${m.mentorName} will no longer see it. You can send a new request later.`,
      confirmLabel: 'Cancel request',
      danger: true,
      run: (id) => cancel.mutate(id, { onSuccess: finish('Request cancelled.') }),
      pending: cancel.isPending,
      error: cancel.error,
    },
    complete: {
      title: 'Mark this mentorship completed?',
      description: (m) => `${m.studentName} is notified.`,
      confirmLabel: 'Mark completed',
      run: (id) => complete.mutate(id, { onSuccess: finish('Mentorship completed.') }),
      pending: complete.isPending,
      error: complete.error,
    },
    end: {
      title: 'End this mentorship?',
      description: (m) => `${other(m)} is notified.`,
      confirmLabel: 'End mentorship',
      danger: true,
      run: (id) => cancel.mutate(id, { onSuccess: finish('Mentorship ended.') }),
      pending: cancel.isPending,
      error: cancel.error,
    },
  };
  const dialog = open ? dialogs[open.action] : null;

  return (
    <div>
      <PageHeader
        eyebrow="Long term"
        title="Mentorships"
        description={student ? 'Long term mentoring towards a bigger goal' : 'Students who asked you for long term mentoring'}
        actions={student && <Button asChild variant="secondary"><Link to={paths.student.mentors}><Search /> Find a mentor</Link></Button>}
      />
      {notice && (
        <p role="status" className="mb-4 flex items-start gap-2 rounded-xl bg-success-soft p-3 text-sm text-success">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> {notice}
        </p>
      )}

      <AsyncContent query={mentorships} loading={<ListSkeleton rows={3} />}>
        {(list) => (
          <Tabs defaultValue={list.some((m) => m.status === 'PENDING') ? 'requests' : 'active'}>
            <TabsList>
              {TABS.map((tab) => (
                <TabsTrigger key={tab.key} value={tab.key}>
                  {tab.label} ({list.filter((m) => tab.statuses.includes(m.status)).length})
                </TabsTrigger>
              ))}
            </TabsList>
            {TABS.map((tab) => {
              const items = list.filter((m) => tab.statuses.includes(m.status));
              return (
                <TabsContent key={tab.key} value={tab.key} className="space-y-3">
                  {items.length === 0 ? (
                    <EmptyState
                      icon={Handshake}
                      title={`No ${tab.label.toLowerCase()}`}
                      description={student ? 'Open a mentor profile and choose "Request mentorship" to start.' : 'Requests from students appear here.'}
                    />
                  ) : (
                    items.map((m) => <MentorshipCard key={m.id} mentorship={m} counterpart={counterpart} actions={actions(m)} />)
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        )}
      </AsyncContent>

      <ConfirmDialog
        open={!!open}
        onClose={() => setOpen(null)}
        onConfirm={() => open && dialog?.run(open.mentorship.id)}
        loading={dialog?.pending ?? false}
        title={dialog?.title ?? ''}
        description={open && dialog ? dialog.description(open.mentorship) : ''}
        confirmLabel={dialog?.confirmLabel ?? ''}
        cancelLabel="Go back"
        danger={dialog?.danger}
      >
        {dialog?.error && <p role="alert" className="text-sm text-accent">{dialog.error.message}</p>}
      </ConfirmDialog>
    </div>
  );
}
