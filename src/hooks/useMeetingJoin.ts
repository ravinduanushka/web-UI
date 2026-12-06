import type { Session, SessionViewer } from '@/types';
import { useSession } from '@/auth/session';
import { useMyMentorProfile } from '@/data/mentors';
import { useStartSession } from '@/data/sessions';
import { canJoin, isSessionMentor, joinState } from '@/lib/sessions';
import { useNow } from './useNow';

// who may join, whether the meeting is open right now, and what a join does
export function useMeetingJoin() {
  const user = useSession((s) => s.user);
  const isMentor = user?.role === 'MENTOR';
  const mentorProfile = useMyMentorProfile(isMentor);
  const start = useStartSession();
  const now = useNow();
  const viewer: SessionViewer | null = user && { userId: user.id, mentorId: mentorProfile.data?.id ?? null };

  return {
    now,
    // a mentor is matched by profile id, so participation is unknown until it loads
    ready: !isMentor || !mentorProfile.isPending,
    isParticipant: (s: Session) => canJoin(s, viewer),
    isMentor: (s: Session) => isSessionMentor(s, viewer),
    canJoinNow: (s: Session) => canJoin(s, viewer) && joinState(s, now) === 'open',
    // the link opens regardless, a refused start (already started) changes nothing for the people in the call
    onJoin: (s: Session) => {
      if (isSessionMentor(s, viewer)) start.mutate(s.id);
    },
  };
}
