import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Video } from 'lucide-react';
import type { Session } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { CopyLinkButton } from '@/components/common/CopyLinkButton';
import { MEETING_JOIN_OPENS_MINUTES } from '@/config/constants';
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

const JOIN_OPENS = durationLabel(MEETING_JOIN_OPENS_MINUTES);

function unavailableMessage(session: Session) {
  if (awaitsPayment(session)) return 'Once the payment is confirmed, the meeting link and time appear here.';
  if (session.status === 'PENDING') return 'Once the mentor accepts, the meeting link and time appear here.';
  if (session.status === 'COMPLETED') return 'This session is completed.';
  return 'This session was cancelled, so there is no meeting.';
}

const joinOpensAt = (session: Session) =>
  formatDateTime(new Date(Date.parse(session.startsAt) - MEETING_JOIN_OPENS_MINUTES * 60_000).toISOString());

interface Content {
  message: string;
  showLink: boolean;
  settingsLabel?: string;
}

function studentContent(session: Session, state: JoinState): Content {
  switch (state) {
    case 'early':
      return {
        message: `Your session starts ${formatDateTime(session.startsAt)}. Join opens ${JOIN_OPENS} before (${joinOpensAt(session)}), and we remind you then.`,
        showLink: true,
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
  if (state === 'missing') {
    return {
      message: `Add your meeting link so ${session.studentName} can join. They get it by email and notification as soon as you save it.`,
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
        ? `${session.studentName} already has this link. Join opens ${JOIN_OPENS} before the start (${joinOpensAt(session)}), and you both get a reminder then.`
        : `The meeting is open. If you change the link now, ${session.studentName} gets an alert and an email with the new one.`,
    showLink: true,
    settingsLabel: 'Change link',
  };
}

// the mentor's own link, shared with the student once the session is confirmed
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
            <p className="break-all text-sm text-ink">{url}</p>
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
