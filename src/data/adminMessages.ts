import { useEffect, useState } from 'react';
import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query';
import type { AdminChatMessage, AdminConversation, Role } from '@/types';
import { api, apiBlob, type Page } from './http';
import { keys } from './keys';

const PAGE_SIZE = 50;

export interface AdminConversationResponse {
  id: string;
  participants: { id: string; name: string | null; role: Role | null; email: string | null }[];
  lastMessage: { content: string; sentAt: string } | null;
  messageCount: number;
  createdAt: string;
}

export interface AdminMessageResponse {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  attachmentKey: string | null;
  sentAt: string;
  readAt: string | null;
}

export const toAdminConversation = (c: AdminConversationResponse): AdminConversation => ({
  id: c.id,
  participants: c.participants.map((p) => ({ id: p.id, name: p.name ?? 'Deleted account', role: p.role, email: p.email })),
  lastMessage: c.lastMessage && { text: c.lastMessage.content, sentAt: c.lastMessage.sentAt },
  messageCount: c.messageCount,
  createdAt: c.createdAt,
});

const toAdminMessage = (m: AdminMessageResponse): AdminChatMessage => ({
  id: m.id,
  senderId: m.senderId,
  text: m.content,
  attachmentKey: m.attachmentKey,
  sentAt: m.sentAt,
  readAt: m.readAt,
});

const nextPage = <T>(last: Page<T>) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined);

export const adminMessagesApi = {
  conversations: (userId: string | null, page: number) =>
    api<Page<AdminConversationResponse>>('/api/admin/conversations', { query: { userId, page, size: PAGE_SIZE } }).then((p) => ({
      ...p,
      content: p.content.map(toAdminConversation),
    })),

  // read only on the api, opening a chat never changes the users' unread counts
  messages: (conversationId: string, page: number) =>
    api<Page<AdminMessageResponse>>(`/api/admin/conversations/${conversationId}/messages`, { query: { page, size: PAGE_SIZE } }).then(
      (p) => ({ ...p, content: p.content.map(toAdminMessage) }),
    ),
};

const flatten = <T>(data: InfiniteData<Page<T>>) => data.pages.flatMap((p) => p.content);

export const useAdminConversations = (userId: string | null) =>
  useInfiniteQuery({
    queryKey: keys.adminConversations(userId),
    queryFn: ({ pageParam }) => adminMessagesApi.conversations(userId, pageParam),
    initialPageParam: 0,
    getNextPageParam: nextPage,
    select: (data) => ({ items: flatten(data), total: data.pages[0]?.totalElements ?? 0 }),
  });

// the api pages newest first, the thread reads oldest to newest so older pages go on top
export const useAdminMessages = (conversationId: string | null) =>
  useInfiniteQuery({
    queryKey: keys.adminMessages(conversationId ?? ''),
    queryFn: ({ pageParam }) => adminMessagesApi.messages(conversationId ?? '', pageParam),
    initialPageParam: 0,
    getNextPageParam: nextPage,
    enabled: !!conversationId,
    select: (data) => flatten(data).reverse(),
  });

// fetches a protected file with the token, the object url is freed on unmount
export function useAttachmentUrl(key: string) {
  const [state, setState] = useState<{ url: string | null; error: Error | null }>({ url: null, error: null });

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    apiBlob(`/api/files/${key}`).then(
      (blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setState({ url, error: null });
      },
      (error: Error) => !cancelled && setState({ url: null, error }),
    );
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key]);

  return { ...state, isPending: !state.url && !state.error };
}
