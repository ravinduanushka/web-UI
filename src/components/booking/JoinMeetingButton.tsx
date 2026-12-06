import type { ReactNode } from 'react';
import { Video } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { isJoinableMeetingUrl } from '@/lib/sessions';

interface JoinMeetingButtonProps {
  url: string | null;
  onJoin?: () => void;
  size?: 'sm' | 'md';
  children?: ReactNode;
}

// opens the meeting in a new tab, a link that is not a known meeting host is never rendered
export function JoinMeetingButton({ url, onJoin, size = 'md', children = 'Join meeting' }: JoinMeetingButtonProps) {
  if (!isJoinableMeetingUrl(url)) return null;
  return (
    <Button asChild size={size}>
      <a href={url} target="_blank" rel="noopener noreferrer" onClick={onJoin}>
        <Video aria-hidden /> {children}
      </a>
    </Button>
  );
}
