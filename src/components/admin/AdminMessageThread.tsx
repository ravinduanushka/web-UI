import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye } from 'lucide-react';
import type { AdminChatMessage, AdminChatParticipant } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ROLE_LABELS } from '@/config/options';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';

interface AdminMessageThreadProps {
  participants: AdminChatParticipant[];
  messages?: AdminChatMessage[];
  // replaces the message list e.g. a skeleton or error
  status?: ReactNode;
  userPath: (id: string) => string;
  onBack: () => void;
  // shown above the oldest loaded message when the api has more
  loadEarlier?: ReactNode;
  renderAttachment: (key: string) => ReactNode;
}

const roleLabel = (p?: AdminChatParticipant) => (p?.role ? ROLE_LABELS[p.role] : 'Deleted account');

// read only view of one chat, the first person on the left and the other on the right
export function AdminMessageThread({ participants, messages, status, userPath, onBack, loadEarlier, renderAttachment }: AdminMessageThreadProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const byId = new Map(participants.map((p) => [p.id, p]));
  const rightId = participants[1]?.id;
  const newestId = messages?.at(-1)?.id;

  // only jumps to the bottom when a newer message arrives, not when earlier ones load on top
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [newestId]);

  return (
    <section aria-label="Conversation" className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Button variant="ghost" size="icon" className="-ml-2 size-9 lg:hidden" aria-label="Back to conversations" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <div className="min-w-0 flex-1 space-y-0.5">
          {participants.map((p) => (
            <p key={p.id} className="truncate text-sm">
              <Link to={userPath(p.id)} className="font-semibold text-ink hover:underline">{p.name}</Link>
              <span className="text-ink-muted"> · {roleLabel(p)}{p.email ? ` · ${p.email}` : ''}</span>
            </p>
          ))}
        </div>
        <Badge className="shrink-0"><Eye className="size-3.5" /> Read only</Badge>
      </header>

      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto bg-page/50 p-4">
        {status ?? (
          messages && messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-secondary">No messages in this conversation yet.</p>
          ) : (
            <>
              {loadEarlier && <div className="mb-3 flex justify-center">{loadEarlier}</div>}
              <ol className="space-y-3">
                {messages?.map((m) => {
                  const sender = byId.get(m.senderId);
                  const right = m.senderId === rightId;
                  return (
                    <li key={m.id} className={cn('flex flex-col', right ? 'items-end' : 'items-start')}>
                      <span className="mb-1 text-xs font-medium text-ink-secondary">
                        {sender?.name ?? 'Unknown sender'} <span className="font-normal text-ink-muted">· {roleLabel(sender)}</span>
                      </span>
                      <div
                        className={cn(
                          'max-w-[85%] space-y-2 rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-wrap text-ink sm:max-w-[70%]',
                          right ? 'rounded-br-md bg-brand-soft' : 'rounded-bl-md border border-line bg-surface',
                        )}
                      >
                        {m.text && <p>{m.text}</p>}
                        {m.attachmentKey && renderAttachment(m.attachmentKey)}
                      </div>
                      <span className="mt-1 text-[11px] text-ink-muted">
                        {formatDateTime(m.sentAt)} · {m.readAt ? `Read ${formatDateTime(m.readAt)}` : 'Not read yet'}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </>
          )
        )}
      </div>
    </section>
  );
}
