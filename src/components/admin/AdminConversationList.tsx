import type { AdminConversation } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { ROLE_LABELS } from '@/config/options';
import { cn } from '@/lib/cn';
import { formatMessageTime } from '@/lib/format';

interface AdminConversationListProps {
  conversations: AdminConversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const participantNames = (c: AdminConversation) => c.participants.map((p) => p.name).join(' and ');

// every chat on the platform with both people, the latest message and how many were sent
export function AdminConversationList({ conversations, selectedId, onSelect }: AdminConversationListProps) {
  return (
    <ul aria-label="Conversations" className="divide-y divide-line">
      {conversations.map((c) => {
        const active = c.id === selectedId;
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              aria-current={active || undefined}
              className={cn(
                'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle',
                active && 'bg-brand-soft hover:bg-brand-soft',
              )}
            >
              <span className="flex shrink-0 -space-x-3">
                {c.participants.slice(0, 2).map((p) => (
                  <Avatar key={p.id} name={p.name} size="sm" className="ring-2 ring-surface" />
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium text-ink">{participantNames(c)}</span>
                  <span className="shrink-0 text-xs text-ink-muted">{formatMessageTime(c.lastMessage?.sentAt ?? c.createdAt)}</span>
                </span>
                <span className="block truncate text-xs text-ink-muted">
                  {c.participants.map((p) => (p.role ? ROLE_LABELS[p.role] : 'Deleted account')).join(' · ')}
                </span>
                <span className="mt-1 flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-ink-secondary">{c.lastMessage?.text || 'No messages yet'}</span>
                  <span className="shrink-0 text-xs text-ink-muted">
                    {c.messageCount} {c.messageCount === 1 ? 'message' : 'messages'}
                  </span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
