import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, MessagesSquare, X } from 'lucide-react';
import type { AdminConversation } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { AsyncContent } from '@/components/common/AsyncContent';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { AdminConversationList } from '@/components/admin/AdminConversationList';
import { AdminMessageThread } from '@/components/admin/AdminMessageThread';
import { MessageAttachment } from '@/components/admin/MessageAttachment';
import { useAdminConversations, useAdminMessages, useAttachmentUrl } from '@/data/adminMessages';
import { cn } from '@/lib/cn';
import { paths } from '@/app/paths';

function Attachment({ fileKey }: { fileKey: string }) {
  const { url, isPending, error } = useAttachmentUrl(fileKey);
  return <MessageAttachment url={url} isPending={isPending} error={error} />;
}

const matches = (c: AdminConversation, q: string) =>
  !q || c.participants.some((p) => p.name.toLowerCase().includes(q) || (p.email ?? '').toLowerCase().includes(q));

// every student and mentor chat for moderation, the admin can read but never send
export default function AdminMessagesPage() {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('c');
  const userId = params.get('userId');
  const conversations = useAdminConversations(userId);
  const messages = useAdminMessages(selectedId);
  const [filter, setFilter] = useState('');

  const loaded = conversations.data?.items ?? [];
  const selected = loaded.find((c) => c.id === selectedId) ?? null;
  const filteredUser = userId ? loaded.flatMap((c) => c.participants).find((p) => p.id === userId) : undefined;
  const q = filter.trim().toLowerCase();
  // the search covers the pages loaded so far, the api has no text search
  const shown = loaded.filter((c) => matches(c, q));

  function setParam(name: 'c' | 'userId', value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name === 'userId') next.delete('c');
    setParams(next);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Messages"
        description={
          conversations.data ? `${conversations.data.total} ${conversations.data.total === 1 ? 'conversation' : 'conversations'}, read only` : 'Every conversation, read only'
        }
      />

      {userId && (
        <div className="mb-4 flex items-center gap-2 text-sm text-ink-secondary">
          <span>
            Showing chats with <span className="font-medium text-ink">{filteredUser?.name ?? 'this user'}</span>
          </span>
          <Button variant="ghost" size="sm" onClick={() => setParam('userId', null)}>
            <X /> Show all
          </Button>
        </div>
      )}

      <AsyncContent query={conversations} loading={<ListSkeleton rows={4} rowClassName="h-16" />}>
        {({ items }) =>
          items.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title="No conversations yet"
              description={userId ? 'This user has not chatted with anyone.' : 'Chats between students and mentors will appear here.'}
            />
          ) : (
            <Card className="grid h-[calc(100dvh-12rem)] min-h-104 overflow-hidden lg:grid-cols-[22rem_1fr]">
              <div className={cn('flex min-h-0 flex-col lg:border-r lg:border-line', selectedId && 'hidden lg:flex')}>
                <div className="border-b border-line p-3">
                  <SearchInput label="Search conversations" placeholder="Search by name or email" value={filter} onChange={(e) => setFilter(e.target.value)} />
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  {shown.length === 0 ? (
                    <p className="px-4 py-10 text-center text-sm text-ink-secondary">No loaded conversations match “{filter.trim()}”.</p>
                  ) : (
                    <AdminConversationList conversations={shown} selectedId={selectedId} onSelect={(id) => setParam('c', id)} />
                  )}
                  {conversations.hasNextPage && (
                    <div className="flex justify-center p-3">
                      <Button variant="secondary" size="sm" loading={conversations.isFetchingNextPage} onClick={() => conversations.fetchNextPage()}>
                        Load more
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className={cn('min-h-0', !selectedId && 'hidden lg:block')}>
                {selectedId ? (
                  <AdminMessageThread
                    key={selectedId}
                    participants={selected?.participants ?? []}
                    messages={messages.data}
                    userPath={paths.admin.userMessages}
                    onBack={() => setParam('c', null)}
                    renderAttachment={(key) => <Attachment fileKey={key} />}
                    status={
                      messages.isPending ? (
                        <ListSkeleton rows={3} rowClassName="h-12" />
                      ) : messages.error ? (
                        <ErrorState message={messages.error.message} onRetry={() => messages.refetch()} />
                      ) : undefined
                    }
                    loadEarlier={
                      messages.hasNextPage && (
                        <Button variant="secondary" size="sm" loading={messages.isFetchingNextPage} onClick={() => messages.fetchNextPage()}>
                          Show earlier messages
                        </Button>
                      )
                    }
                  />
                ) : (
                  <EmptyState
                    icon={MessageSquare}
                    title="Select a conversation"
                    description="Choose a chat from the list to read it. Opening it does not mark anything as read."
                    className="h-full"
                  />
                )}
              </div>
            </Card>
          )
        }
      </AsyncContent>
    </div>
  );
}
