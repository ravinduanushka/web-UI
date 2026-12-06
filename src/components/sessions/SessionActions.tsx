import { CalendarClock, Check, CheckCircle2, MessageSquare, Star, X } from 'lucide-react';
import type { RescheduleRequest, Session } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { CANCELLATION_WINDOW_HOURS } from '@/config/constants';
import { canMessageAbout } from '@/data/messages';
import { formatDateTime } from '@/lib/format';
import { awaitsPayment, canCancel, canReschedule, hasStarted, needsMentorAnswer } from '@/lib/sessions';

interface SessionActionsProps {
  session: Session;
  viewerRole: 'STUDENT' | 'MENTOR';
  // the open slot change request of this session, if any
  changeRequest?: RescheduleRequest | null;
  answeringChange?: boolean;
  accepting?: boolean;
  completing?: boolean;
  messaging?: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onCancel: () => void;
  // students ask for a change, mentors pick the new time or decline
  onRequestChange: () => void;
  onChooseTime: () => void;
  onDeclineChange: () => void;
  onComplete: () => void;
  onReview: () => void;
  onMessage: () => void;
  now?: Date;
}

function Hint({ children }: { children: string }) {
  return <p className="text-xs text-ink-muted">{children}</p>;
}

// every action the viewer can take on this session, with the reason when one is not available
export function SessionActions(props: SessionActionsProps) {
  const { session, viewerRole, changeRequest, answeringChange, accepting, completing, messaging, now = new Date() } = props;
  const student = viewerRole === 'STUDENT';
  const other = student ? 'mentor' : 'student';
  const pending = session.status === 'PENDING';
  const confirmed = session.status === 'CONFIRMED';
  const movable = (pending || confirmed) && canReschedule(session, now);
  const cancellable = canCancel(session, now);

  return (
    <Card className="h-fit">
      <CardHeader title="Actions" />
      <CardBody className="space-y-3">
        {awaitsPayment(session) && (
          <p className="text-sm text-ink-secondary">
            {student
              ? 'Waiting for your payment. The session is confirmed as soon as it goes through, with no wait for the mentor.'
              : `Waiting for ${session.studentName} to pay. The session confirms on its own once paid, so there is nothing to accept.`}
          </p>
        )}
        {needsMentorAnswer(session) && !student && (
          <>
            <p className="text-sm text-ink-secondary">
              {session.studentName} asked for this time{session.expiresAt && `. Answer by ${formatDateTime(session.expiresAt)} or it is released`}.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" disabled={accepting} onClick={props.onDecline}><X /> Decline</Button>
              <Button loading={accepting} onClick={props.onAccept}><Check /> Accept</Button>
            </div>
          </>
        )}
        {needsMentorAnswer(session) && student && (
          <p className="text-sm text-ink-secondary">
            Waiting for {session.mentorName} to accept{session.expiresAt && ` by ${formatDateTime(session.expiresAt)}`}. You can withdraw the request any time until then.
          </p>
        )}

        {confirmed && student && hasStarted(session, now) && (
          <Button className="w-full" loading={completing} onClick={props.onComplete}><CheckCircle2 /> Mark as completed</Button>
        )}

        {(pending || confirmed) && (
          <>
            {changeRequest && !student && (
              <div className="space-y-2 rounded-xl bg-brand-soft p-3">
                <p className="text-sm text-ink">
                  {session.studentName} asked for another time{changeRequest.note ? `: “${changeRequest.note}”` : '.'}
                </p>
                {movable ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="sm" variant="secondary" disabled={answeringChange} onClick={props.onDeclineChange}><X /> Decline</Button>
                    <Button size="sm" disabled={answeringChange} onClick={props.onChooseTime}><CalendarClock /> Choose time</Button>
                  </div>
                ) : (
                  <Hint>{`The session is too close to the start to move. Decline the request or message the ${other}.`}</Hint>
                )}
                {!movable && (
                  <Button size="sm" variant="secondary" className="w-full" disabled={answeringChange} onClick={props.onDeclineChange}><X /> Decline</Button>
                )}
              </div>
            )}
            {changeRequest && student && (
              <p className="rounded-xl bg-brand-soft p-3 text-sm text-ink">
                Slot change requested. Your session stays at its current time until {session.mentorName} picks a new one.
              </p>
            )}
            {movable && student && !changeRequest && (
              <Button variant="secondary" className="w-full" onClick={props.onRequestChange}><CalendarClock /> Change time slot</Button>
            )}
            {confirmed && !canReschedule(session, now) && (
              <Hint>{`Times can change up to ${CANCELLATION_WINDOW_HOURS} hours before the start.`}</Hint>
            )}
            {cancellable && (
              <Button variant="secondary" className="w-full" onClick={props.onCancel}>
                <X /> {pending && student ? 'Withdraw request' : 'Cancel session'}
              </Button>
            )}
            {confirmed && !cancellable && !hasStarted(session, now) && (
              <Hint>{`It is too close to the start to cancel here. Message the ${other} instead.`}</Hint>
            )}
          </>
        )}

        {session.status === 'COMPLETED' && student && (
          session.reviewed ? (
            <Badge tone="success"><CheckCircle2 className="size-3" aria-hidden /> You reviewed this session</Badge>
          ) : (
            <Button className="w-full" onClick={props.onReview}><Star /> Write a review</Button>
          )
        )}
        {session.status === 'CANCELLED' && (
          <p className="text-sm text-ink-secondary">
            This session was cancelled{session.cancellationReason ? `: “${session.cancellationReason}”` : '.'}
          </p>
        )}

        {(!student || canMessageAbout(session)) && (
          <Button variant="ghost" className="w-full" loading={messaging} onClick={props.onMessage}>
            <MessageSquare /> Message the {other}
          </Button>
        )}
      </CardBody>
    </Card>
  );
}
