import { Link } from 'react-router-dom';
import type { Role } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { ROLE_LABELS } from '@/config/options';
import { formatDate, formatTime } from '@/lib/format';

// with a href builder names link to the person's admin page, without it they are plain text
export type PersonHref = ((userId: string) => string) | undefined;

interface PersonCellProps {
  id: string | null;
  name: string;
  email?: string | null;
  href: PersonHref;
  role?: Role | null;
}

export function PersonCell({ id, name, email, href, role }: PersonCellProps) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        {href && id ? (
          <Link to={href(id)} className="font-medium text-ink underline-offset-2 hover:underline">{name}</Link>
        ) : (
          <span className="font-medium text-ink">{name}</span>
        )}
        {role && <Badge>{ROLE_LABELS[role]}</Badge>}
      </div>
      {email && <p className="break-all text-xs text-ink-secondary">{email}</p>}
    </div>
  );
}

export function WhenCell({ iso }: { iso: string }) {
  return (
    <>
      <p className="whitespace-nowrap">{formatDate(iso)}</p>
      <p className="text-xs text-ink-secondary">{formatTime(iso)}</p>
    </>
  );
}
