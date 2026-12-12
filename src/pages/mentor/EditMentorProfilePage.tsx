import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import type { Mentor, User } from '@/types';
import { Skeleton } from '@/components/ui/Skeleton';
import { AsyncContent } from '@/components/common/AsyncContent';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { BankAccountSection } from '@/components/profile/BankAccountSection';
import { MeetingLinkSection, MEETING_LINK_SECTION_ID } from '@/components/profile/MeetingLinkSection';
import { MentorProfileForm } from '@/components/profile/MentorProfileForm';
import { useSession } from '@/auth/session';
import { isFeatureOn } from '@/config/features';
import { useMyMeetingLink, useMyMentorProfile, useUpdateMyMeetingLink, useUpdateMyMentorProfile } from '@/data/mentors';
import { useMentorSessions } from '@/data/sessions';
import { useNow } from '@/hooks/useNow';
import { paths } from '@/app/paths';
import { emptyExtras } from '@/lib/profile';
import { sharesMeetingLink } from '@/lib/sessions';

// used when onboarding did not create the mentor record, saving creates it
function blankMentor(user: User | null): Mentor {
  return {
    ...emptyExtras(),
    id: '',
    name: user?.name ?? '',
    title: '',
    organization: '',
    industry: '',
    avatarUrl: user?.avatarUrl ?? null,
    bio: '',
    skills: [],
    experienceYears: 0,
    hourlyRate: 0,
    rating: 0,
    reviewCount: 0,
    isVerified: false,
  };
}

function MeetingLinkPanel() {
  const link = useMyMeetingLink();
  const update = useUpdateMyMeetingLink();
  const sessions = useMentorSessions();
  const now = useNow();
  const { hash } = useLocation();
  const studentsWithLink = sessions.data?.filter((s) => sharesMeetingLink(s, now)).length ?? 0;

  // session pages link straight to this card
  useEffect(() => {
    if (hash === `#${MEETING_LINK_SECTION_ID}` && link.data) {
      document.getElementById(MEETING_LINK_SECTION_ID)?.scrollIntoView({ block: 'start' });
    }
  }, [hash, link.data]);

  return (
    <AsyncContent query={link} loading={<Skeleton className="h-48" />}>
      {(data) => (
        <MeetingLinkSection
          link={data}
          studentsWithLink={studentsWithLink}
          saving={update.isPending}
          onSave={update.mutateAsync}
        />
      )}
    </AsyncContent>
  );
}

export default function EditMentorProfilePage() {
  const user = useSession((s) => s.user);
  const mentor = useMyMentorProfile();
  const update = useUpdateMyMentorProfile();

  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="About you" title="Profile" description="What students see when they find and book you" />
      {isFeatureOn('mentorMeetingLink') && (
        <div className="mb-6">
          <MeetingLinkPanel />
        </div>
      )}
      <div className="mb-6">
        <BankAccountSection />
      </div>
      <AsyncContent query={mentor} loading={<ListSkeleton rows={4} rowClassName="h-48" />}>
        {(data) => {
          const profile = data ?? blankMentor(user);
          return (
            <MentorProfileForm
              // the profile id is empty until the first save creates it, the user id keeps the form mounted
              key={user?.id ?? profile.id}
              mentor={profile}
              email={user?.email ?? ''}
              publicPath={paths.mentor(profile.id)}
              saving={update.isPending}
              onSave={update.mutateAsync}
            />
          );
        }}
      </AsyncContent>
    </div>
  );
}
