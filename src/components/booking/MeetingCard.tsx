import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Video } from 'lucide-react';
import type { Session } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { CopyLinkButton } from '@/components/common/CopyLinkButton';
import { MEETING_LINK_REVEAL_MINUTES } from '@/config/constants';
import { durationLabel, formatDateTime } from '@/lib/format';
import { awaitsPayment, joinState, type JoinState } from '@/lib/sessions';
import { JoinMeetingButton } from './JoinMeetingButton';

interface MeetingCardProps {
  session: Session;
  // only the mentor and student of this booking see and use the link
  isParticipant: boolean;
  // the session's mentor owns the link and always sees it
  isMentor?: boolean;
  // where the mentor adds or changes their link, absent when that is not available
  linkSettingsPath?: string;
  onJoin?: () => void;
  now?: Date;
}

const REVEAL = durationLabel(MEETING_LINK_REVEAL_MINUTES);

function unavailableMessage(session: Session) {
  if (awaitsPayment(session)) return `Once the payment is confirmed, the meeting link appears here ${REVEAL} before the start.`;
  if (session.status === 'PENDING') return `Once the mentor accepts, the meeting link appears here ${REVEAL} before the start.`;
  if (session.status === 'COMPLETED') return 'This session is completed.';
  return 'This session was cancelled, so there is no meeting.';
}

function revealTime(session: Session) {
  return formatDateTime(new Date(Date.parse(session.startsAt) - MEETING_LINK_REVEAL_MINUTES * 60_000).toISOString());
}

interface Content {
  message: string;
  // the link itself is shown only when the viewer may use it now
  showLink: boolean;
  settingsLabel?: string;
}

function studentContent(session: Session, state: JoinState): Content {
  switch (state) {
    case 'early':
      return {
        message: `Your meeting link appears here ${REVEAL} before the start (${revealTime(session)}). We also email it to you and send you a notification.`,
        showLink: false,
      };
    case 'missing':
      return { message: `${session.mentorName} has not added a meeting link yet. You get a notification and an email as soon as they do.`, showLink: false };
    case 'invalid':
      return { message: `The meeting link does not work. Message ${session.mentorName} to get a working link.`, showLink: false };
    default:
      return { message: 'The meeting is open. Join with the link below.', showLink: true };
  }
}

function mentorContent(session: Session, state: JoinState): Content {
  if (!session.meetingUrl) {
    return {
      message: `Add your meeting link so ${session.studentName} can join. They get it ${REVEAL} before the start.`,
      showLink: false,
      settingsLabel: 'Add meeting link',
    };
  }
  if (state === 'invalid') {
    return { message: 'Your meeting link does not work. Update it in your profile.', showLink: false, settingsLabel: 'Change link' };
  }
  return {
    message:
      state === 'early'
        ? `${session.studentName} gets this link ${REVEAL} before the start (${revealTime(session)}), by email and notification.`
        : `The meeting is open. If you change the link now, ${session.studentName} gets an alert and an email with the new one.`,
    showLink: true,
    settingsLabel: 'Change link',
  };
}

// the mentor's own link, which the student only gets shortly before the start
export function MeetingCard({ session, isParticipant, isMentor = false, linkSettingsPath, onJoin, now }: MeetingCardProps) {
  const state = joinState(session, now);
  const url = session.meetingUrl;

  let body: ReactNode;
  if (!isParticipant) {
    body = <Status>Only the mentor and student of this session can join the meeting.</Status>;
  } else if (state === 'unavailable' || state === 'ended') {
    body = <Status>{state === 'ended' ? 'This session has ended.' : unavailableMessage(session)}</Status>;
  } else {
    const content = isMentor ? mentorContent(session, state) : studentContent(session, state);
    body = (
      <>
        <Status>{content.message}</Status>
        {content.showLink && url && (
          <>
            {isMentor && <p className="break-all text-sm text-ink">{url}</p>}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              {state === 'open' ? <JoinMeetingButton url={url} onJoin={onJoin} /> : <Button disabled><Video /> Join opens soon</Button>}
              <CopyLinkButton url={url} label="Copy meeting link" className="sm:w-48" />
            </div>
          </>
        )}
        {isMentor && linkSettingsPath && content.settingsLabel && (
          <Button asChild variant={url ? 'ghost' : 'primary'} size="sm">
            <Link to={linkSettingsPath}>{url ? <Pencil aria-hidden /> : <Plus aria-hidden />} {content.settingsLabel}</Link>
          </Button>
        )}
      </>
    );
  }

  return (
    <Card>
      <CardHeader title={<><Video className="size-4 text-ink-secondary" aria-hidden /> Meeting</>} />
      <CardBody className="space-y-3">{body}</CardBody>
    </Card>
  );
}

function Status({ children }: { children: ReactNode }) {
  return <p role="status" className="text-sm text-ink-secondary">{children}</p>;
}
