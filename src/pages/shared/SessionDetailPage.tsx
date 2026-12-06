import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, CreditCard, RotateCcw } from 'lucide-react';
import type { RescheduleRequest, Session, SessionTask, SessionTaskType } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AsyncContent } from '@/components/common/AsyncContent';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { MeetingCard } from '@/components/booking/MeetingCard';
import { MeetingLinkDialog } from '@/components/booking/MeetingLinkDialog';
import { PaymentResultBanner } from '@/components/booking/PaymentResultBanner';
import { ReasonDialog } from '@/components/booking/ReasonDialog';
import { RescheduleDialog } from '@/components/booking/RescheduleDialog';
import { RequestSlotChangeDialog } from '@/components/booking/RequestSlotChangeDialog';
import { ReviewDialog } from '@/components/booking/ReviewDialog';
import { SessionStatusBadge } from '@/components/booking/SessionStatusBadge';
import { SessionActions } from '@/components/sessions/SessionActions';
import { SessionPlan } from '@/components/sessions/SessionPlan';
import { TaskDialog } from '@/components/sessions/TaskDialog';
import { useSession } from '@/auth/session';
import { useMentorSlots, useMySlots } from '@/data/mentors';
import { useStartConversation } from '@/data/messages';
import { useBookingPayment, useCreatePayhereCheckout } from '@/data/payments';
import { useBookingRefund, useRequestRefund } from '@/data/refunds';
import { useCreateSessionTask, useDeleteSessionTask, useSessionTasks, useUpdateSessionTask } from '@/data/sessionTasks';
import {
  useCancelSession,
  useCompleteSession,
  useRespondToRequest,
  useReviewSession,
  useSessionDetails,
  useSessionLoadCount,
  useUpdateMeetingLink,
} from '@/data/sessions';
import {
  useApproveRescheduleRequest,
  useCreateRescheduleRequest,
  useRejectRescheduleRequest,
  useRescheduleRequests,
} from '@/data/rescheduleRequests';
import { PAYMENT_CONFIRM_MAX_CHECKS } from '@/config/constants';
import { isFeatureOn } from '@/config/features';
import { useMeetingJoin } from '@/hooks/useMeetingJoin';
import { formatPrice, formatSessionTime } from '@/lib/format';
import { PAYMENT_RETURN_PARAM, paymentReturnUrl, submitPayhereCheckout } from '@/lib/payhere';
import { paths } from '@/app/paths';

type ViewerRole = 'STUDENT' | 'MENTOR';

const areaFor = (role: ViewerRole) => (role === 'STUDENT' ? paths.student : paths.mentorArea);

// the student asks for another time, the mentor never moves a session without a request
function RequestChangeDialog({ session, onDone, onClose }: { session: Session; onDone: () => void; onClose: () => void }) {
  const slots = useMentorSlots(session.mentorId ?? '');
  const create = useCreateRescheduleRequest();
  return (
    <RequestSlotChangeDialog
      session={session}
      slots={slots}
      saving={create.isPending}
      saveError={create.error?.message}
      onClose={onClose}
      onSend={({ note, preferredSlotIds }) => create.mutate({ sessionId: session.id, note, preferredSlotIds }, { onSuccess: onDone })}
    />
  );
}

// the mentor picks one of their own free slots to answer a request
function ChooseTimeDialog({ session, request, onDone, onClose }: { session: Session; request: RescheduleRequest; onDone: () => void; onClose: () => void }) {
  const slots = useMySlots();
  const approve = useApproveRescheduleRequest();
  return (
    <RescheduleDialog
      session={session}
      withName={session.studentName}
      slots={slots}
      request={request}
      notice="The student is notified of the new time."
      saving={approve.isPending}
      saveError={approve.error?.message}
      onClose={onClose}
      onConfirm={(slot) => approve.mutate({ requestId: request.id, slotId: slot.id }, { onSuccess: onDone })}
    />
  );
}

function PlanSection({ session, role }: { session: Session; role: ViewerRole }) {
  const tasks = useSessionTasks(session.id);
  const create = useCreateSessionTask();
  const update = useUpdateSessionTask();
  const remove = useDeleteSessionTask();
  const [editing, setEditing] = useState<{ task?: SessionTask; type: SessionTaskType } | null>(null);
  const saving = create.isPending || (update.isPending && !!editing);
  const busyId = (update.isPending && update.variables?.id) || (remove.isPending && remove.variables?.id) || null;

  function save(input: Parameters<typeof create.mutate>[0]) {
    const done = { onSuccess: () => setEditing(null) };
    if (editing?.task) update.mutate({ ...input, id: editing.task.id }, done);
    else create.mutate(input, done);
  }

  return (
    <>
      <AsyncContent query={tasks} loading={<ListSkeleton rows={2} rowClassName="h-20" />}>
        {(list) => (
          <SessionPlan
            tasks={list}
            viewerRole={role}
            editable={session.status !== 'CANCELLED'}
            busyId={busyId}
            onAdd={(type) => { create.reset(); setEditing({ type }); }}
            onEdit={(task) => { update.reset(); setEditing({ task, type: task.type }); }}
            onToggle={(task) => update.mutate({ sessionId: session.id, id: task.id, done: !task.done })}
            onDelete={(task) => remove.mutate({ sessionId: session.id, id: task.id })}
          />
        )}
      </AsyncContent>
      {(update.error || remove.error) && !editing && (
        <p role="alert" className="text-sm text-accent">{(update.error ?? remove.error)?.message}</p>
      )}
      {editing && (
        <TaskDialog
          task={editing.task}
          defaultType={editing.type}
          saving={saving}
          saveError={(editing.task ? update.error : create.error)?.message}
          onClose={() => setEditing(null)}
          onSave={(input) => save({ ...input, sessionId: session.id })}
        />
      )}
    </>
  );
}

function PaymentAndRefundCard({ session }: { session: Session }) {
  const paymentQuery = useBookingPayment(session.id);
  const refundQuery = useBookingRefund(session.id);
  const payhere = useCreatePayhereCheckout();
  const requestRefund = useRequestRefund();
  const [refundOpen, setRefundOpen] = useState(false);

  if (session.price <= 0) return null;

  const payment = paymentQuery.data;
  const refund = refundQuery.data;
  const canPay = session.status === 'PENDING' && (!payment || payment.status === 'PENDING' || payment.status === 'FAILED');
  const canRefund = payment?.status === 'PAID' && (!refund || refund.status === 'REJECTED' || refund.status === 'FAILED');

  async function handlePay() {
    const checkout = await payhere.mutateAsync({
      bookingId: session.id,
      returnUrl: paymentReturnUrl(window.location.origin, session.id),
      cancelUrl: `${window.location.origin}${paths.student.session(session.id)}`,
    });
    submitPayhereCheckout(checkout);
  }

  return (
    <Card className="p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="size-4 text-ink-secondary" aria-hidden />
          <h2 className="text-sm font-semibold text-ink">Payment & Refund</h2>
        </div>
        {payment ? (
          <Badge tone={payment.status === 'PAID' ? 'success' : payment.status === 'REFUNDED' ? 'info' : 'accent'}>
            {payment.status}
          </Badge>
        ) : (
          <Badge tone="neutral">UNPAID</Badge>
        )}
      </div>

      {payment?.orderId && (
        <p className="text-xs text-ink-secondary">Order ID: {payment.orderId}</p>
      )}

      {refund && (
        <div className="rounded-xl bg-surface-subtle p-3 text-xs space-y-1">
          <p className="font-medium text-ink">Refund status: {refund.status}</p>
          {refund.reason && <p className="text-ink-secondary">Reason: {refund.reason}</p>}
          {refund.adminNote && <p className="text-ink-secondary">Note: {refund.adminNote}</p>}
        </div>
      )}

      {(payhere.error || requestRefund.error) && (
        <p role="alert" className="text-xs text-accent">{(payhere.error ?? requestRefund.error)?.message}</p>
      )}

      <div className="flex flex-wrap gap-2">
        {canPay && (
          <Button type="button" size="sm" onClick={() => void handlePay()} disabled={payhere.isPending}>
            <CreditCard className="size-4" aria-hidden />
            {payhere.isPending ? 'Opening PayHere...' : `Pay ${formatPrice(session.price)} with PayHere`}
          </Button>
        )}
        {canRefund && (
          <Button type="button" size="sm" variant="secondary" onClick={() => { requestRefund.reset(); setRefundOpen(true); }}>
            <RotateCcw className="size-4" aria-hidden />
            Request refund
          </Button>
        )}
      </div>

      {refundOpen && (
        <ReasonDialog
          title="Request a refund"
          description="Tell us why you are requesting a refund for this session. Your request will be reviewed according to our refund policy."
          confirmLabel="Submit refund request"
          loading={requestRefund.isPending}
          error={requestRefund.error?.message}
          onClose={() => setRefundOpen(false)}
          onConfirm={(reason) =>
            requestRefund.mutate(
              { bookingId: session.id, reason: reason || 'Session cancelled' },
              { onSuccess: () => setRefundOpen(false) },
            )
          }
        />
      )}
    </Card>
  );
}

type OpenDialog = 'cancel' | 'decline' | 'requestChange' | 'chooseTime' | 'declineChange' | 'review' | 'link' | null;

interface PaymentReturn {
  checking: boolean;
  onRefresh: () => void;
}

function SessionDetails({ session, role, paymentReturn }: { session: Session; role: ViewerRole; paymentReturn: PaymentReturn | null }) {
  const user = useSession((s) => s.user);
  const navigate = useNavigate();
  const cancel = useCancelSession();
  const respond = useRespondToRequest();
  const complete = useCompleteSession();
  const review = useReviewSession();
  const updateLink = useUpdateMeetingLink();
  const changeRequests = useRescheduleRequests(session.id);
  const rejectChange = useRejectRescheduleRequest();
  const openRequest = changeRequests.data?.find((r) => r.status === 'PENDING') ?? null;
  const startConversation = useStartConversation();
  const meeting = useMeetingJoin();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const student = role === 'STUDENT';
  const otherName = student ? session.mentorName : session.studentName;
  const error = respond.error ?? complete.error ?? startConversation.error;

  function open(next: OpenDialog) {
    [cancel, respond, review, updateLink, rejectChange].forEach((m) => m.reset());
    setNotice(null);
    setDialog(next);
  }

  const finish = (message: string) => () => {
    setDialog(null);
    setNotice(message);
  };

  function message() {
    if (!user) return;
    startConversation.mutate(
      { userId: user.id, otherId: student ? '' : session.studentId ?? '', mentorId: student ? session.mentorId : undefined },
      { onSuccess: (id) => navigate(areaFor(role).conversation(id)) },
    );
  }

  return (
    <div className="space-y-6">
      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start">
        <Avatar name={otherName} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-ink">{session.topic}</h1>
            <SessionStatusBadge status={session.status} />
          </div>
          <p className="mt-1 text-ink-secondary">With {otherName}</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-ink">
            <Calendar className="size-4 text-ink-secondary" aria-hidden />
            {formatSessionTime(session.startsAt, session.endsAt)}
          </p>
        </div>
        <p className="font-display text-lg font-semibold text-ink">{formatPrice(session.price)}</p>
      </Card>

      {paymentReturn && student && <PaymentResultBanner session={session} {...paymentReturn} />}
      {notice && (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-success-soft p-3 text-sm text-success">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> {notice}
        </p>
      )}
      {error && <p role="alert" className="rounded-xl bg-accent-soft p-3 text-sm text-accent">{error.message}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {meeting.ready ? (
            <MeetingCard
              session={session}
              now={meeting.now}
              isParticipant={meeting.isParticipant(session)}
              onJoin={() => meeting.onJoin(session)}
              onEditLink={isFeatureOn('meetingLinkEdit') ? () => open('link') : undefined}
            />
          ) : (
            <Skeleton className="h-36" />
          )}
          {student && <PaymentAndRefundCard session={session} />}
          {isFeatureOn('sessionTasks') && <PlanSection session={session} role={role} />}
        </div>
        <SessionActions
          session={session}
          viewerRole={role}
          changeRequest={openRequest}
          answeringChange={rejectChange.isPending}
          accepting={respond.isPending}
          completing={complete.isPending}
          messaging={startConversation.isPending}
          onAccept={() => respond.mutate({ requestId: session.id, accept: true }, { onSuccess: finish(`Accepted. ${session.studentName} is notified and the Google Meet link appears below once it is created.`) })}
          onDecline={() => open('decline')}
          onCancel={() => open('cancel')}
          onRequestChange={() => open('requestChange')}
          onChooseTime={() => open('chooseTime')}
          onDeclineChange={() => open('declineChange')}
          onComplete={() => complete.mutate(session.id, { onSuccess: finish('Marked as completed. You can now review the session.') })}
          onReview={() => open('review')}
          onMessage={message}
        />
      </div>

      {dialog === 'cancel' && (
        <ReasonDialog
          title={session.status === 'PENDING' && student ? 'Withdraw this request?' : 'Cancel this session?'}
          description={`${otherName} is notified and the time becomes free for others.`}
          confirmLabel={session.status === 'PENDING' && student ? 'Withdraw request' : 'Cancel session'}
          loading={cancel.isPending}
          error={cancel.error?.message}
          onClose={() => setDialog(null)}
          onConfirm={(reason) => cancel.mutate({ sessionId: session.id, reason }, { onSuccess: finish(`Done. ${otherName} has been notified.`) })}
        />
      )}
      {dialog === 'decline' && (
        <ReasonDialog
          title="Decline this request?"
          description={`${session.studentName} is notified and the time opens up again.`}
          confirmLabel="Decline request"
          loading={respond.isPending}
          error={respond.error?.message}
          onClose={() => setDialog(null)}
          onConfirm={(reason) => respond.mutate({ requestId: session.id, accept: false, reason }, { onSuccess: finish('Request declined.') })}
        />
      )}
      {dialog === 'requestChange' && (
        <RequestChangeDialog session={session} onClose={() => setDialog(null)} onDone={finish(`Request sent. ${otherName} will pick a new time, and your session stays as it is until then.`)} />
      )}
      {dialog === 'chooseTime' && openRequest && (
        <ChooseTimeDialog session={session} request={openRequest} onClose={() => setDialog(null)} onDone={finish(`Moved. ${otherName} has been notified of the new time.`)} />
      )}
      {dialog === 'declineChange' && openRequest && (
        <ReasonDialog
          title="Decline the slot change"
          description={`${otherName} keeps the current time. They are notified of your answer.`}
          confirmLabel="Decline request"
          loading={rejectChange.isPending}
          error={rejectChange.error?.message}
          onConfirm={(reason) => rejectChange.mutate({ requestId: openRequest.id, reason }, { onSuccess: finish('Request declined. The session stays at its current time.') })}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'review' && (
        <ReviewDialog
          session={session}
          saving={review.isPending}
          saveError={review.error?.message}
          onClose={() => setDialog(null)}
          onSubmit={(input) => review.mutate({ sessionId: session.id, ...input }, { onSuccess: finish(`Thanks, your review of ${session.mentorName} is now on their profile.`) })}
        />
      )}
      {dialog === 'link' && session.meetingUrl && (
        <MeetingLinkDialog
          current={session.meetingUrl}
          saving={updateLink.isPending}
          saveError={updateLink.error?.message}
          onClose={() => setDialog(null)}
          onSave={(meetingUrl) => updateLink.mutate({ sessionId: session.id, meetingUrl }, { onSuccess: finish(`Meeting link updated. ${otherName} has been notified.`) })}
        />
      )}
    </div>
  );
}

// one session with its meeting link, plan and every action for the viewer
export default function SessionDetailPage({ role }: { role: ViewerRole }) {
  const { id = '' } = useParams();
  const returnedFromPayment = useSearchParams()[0].get(PAYMENT_RETURN_PARAM) === 'success';
  const session = useSessionDetails(id, { awaitingPayment: returnedFromPayment });
  const loads = useSessionLoadCount(id);
  const back = areaFor(role).sessions;
  const paymentReturn = returnedFromPayment
    ? { checking: session.isFetching || loads < PAYMENT_CONFIRM_MAX_CHECKS, onRefresh: () => void session.refetch() }
    : null;

  return (
    <div>
      <Link to={back} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Back to sessions
      </Link>
      <AsyncContent query={session} loading={<ListSkeleton rows={2} rowClassName="h-40" />}>
        {(data) => <SessionDetails session={data} role={role} paymentReturn={paymentReturn} />}
      </AsyncContent>
    </div>
  );
}
