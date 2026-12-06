import { Pencil, Video } from 'lucide-react';
import type { Session } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { CopyLinkButton } from '@/components/common/CopyLinkButton';
import { JOIN_EARLY_MINUTES } from '@/config/constants';
import { awaitsPayment, joinState, type JoinState } from '@/lib/sessions';
import { JoinMeetingButton } from './JoinMeetingButton';

interface MeetingCardProps {
  session: Session;
  // only the mentor and student of this booking see and use the link
  isParticipant: boolean;
  onJoin?: () => void;
  // present only when the viewer may change the link
  onEditLink?: () => void;
  now?: Date;
}

const MESSAGES: Record<Exclude<JoinState, 'unavailable'>, string> = {
  early: `The Google Meet opens ${JOIN_EARLY_MINUTES} minutes before the start. You and the other person join with this same link.`,
  open: 'The Google Meet is open. You and the other person join with this same link.',
  ended: 'This session has ended.',
  preparing: 'Meeting link is being created. It appears here as soon as it is ready.',
  invalid: 'Meeting link unavailable. Message the other person or contact support to get a working link.',
};

function unavailableMessage(session: Session) {
  if (awaitsPayment(session)) return 'The meeting link and time appear here for both of you as soon as the payment is confirmed.';
  if (session.status === 'PENDING') return 'The Google Meet link is created as soon as the mentor accepts the request.';
  if (session.status === 'COMPLETED') return 'This session is completed.';
  return 'This session was cancelled, so there is no meeting.';
}

// one shared Google Meet link for mentor and student
export function MeetingCard({ session, isParticipant, onJoin, onEditLink, now }: MeetingCardProps) {
  const state = joinState(session, now);
  const url = session.meetingUrl;
  const usable = isParticipant && (state === 'open' || state === 'early');

  return (
    <Card>
      <CardHeader
        title={<><Video className="size-4 text-ink-secondary" aria-hidden /> Meeting</>}
        action={isParticipant && onEditLink && url && state !== 'ended' && (
          <Button variant="ghost" size="sm" onClick={onEditLink}><Pencil /> Change link</Button>
        )}
      />
      <CardBody className="space-y-3">
        <p role="status" className="text-sm text-ink-secondary">
          {!isParticipant
            ? 'Only the mentor and student of this session can join the meeting.'
            : state === 'unavailable' ? unavailableMessage(session) : MESSAGES[state]}
        </p>
        {usable && url && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            {state === 'open' ? (
              <JoinMeetingButton url={url} onJoin={onJoin} />
            ) : (
              <Button disabled><Video /> Join opens soon</Button>
            )}
            <CopyLinkButton url={url} label="Copy meeting link" className="sm:w-48" />
          </div>
        )}
      </CardBody>
    </Card>
  );
}
