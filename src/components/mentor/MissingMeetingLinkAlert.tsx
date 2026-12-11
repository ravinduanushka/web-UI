import { Link } from 'react-router-dom';
import { AlertCircle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface MissingMeetingLinkAlertProps {
  settingsPath: string;
}

export function MissingMeetingLinkAlert({ settingsPath }: MissingMeetingLinkAlertProps) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-accent bg-accent-soft p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2 text-sm text-accent">
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          <span className="font-semibold">Add your meeting link.</span> Students who book you get it once they pay. Without one, they have no way to join your sessions.
        </span>
      </p>
      <Button asChild size="sm" className="shrink-0">
        <Link to={settingsPath}><Plus aria-hidden /> Add meeting link</Link>
      </Button>
    </div>
  );
}
