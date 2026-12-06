import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminMessagesApi, type AdminConversationResponse } from './adminMessages';

function respondWith(body: unknown) {
  const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const page = (content: unknown[]) => ({ content, page: 0, size: 50, totalElements: content.length, totalPages: 1 });

const conversation: AdminConversationResponse = {
  id: 'c1',
  participants: [
    { id: 'u-s', name: 'Kasun Fernando', role: 'STUDENT', email: 'kasun@example.com' },
    { id: 'u-gone', name: null, role: null, email: null },
  ],
  lastMessage: { content: 'See you tomorrow', sentAt: '2026-11-04T18:00:00.000Z' },
  messageCount: 12,
  createdAt: '2026-11-01T10:00:00.000Z',
};

describe('adminMessagesApi', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('filters by user and names deleted accounts', async () => {
    const fetchMock = respondWith(page([conversation]));
    const result = await adminMessagesApi.conversations('u-s', 0);
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe('/api/admin/conversations');
    expect(url.searchParams.get('userId')).toBe('u-s');
    expect(url.searchParams.get('page')).toBe('0');
    expect(result.content[0].participants[1].name).toBe('Deleted account');
    expect(result.content[0].lastMessage).toEqual({ text: 'See you tomorrow', sentAt: '2026-11-04T18:00:00.000Z' });
  });

  it('leaves userId out when listing every chat', async () => {
    const fetchMock = respondWith(page([]));
    await adminMessagesApi.conversations(null, 0);
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.has('userId')).toBe(false);
  });

  it('reads a thread from the admin endpoint, not the participant one', async () => {
    const fetchMock = respondWith(
      page([{ id: 'm1', conversationId: 'c1', senderId: 'u-s', content: 'Hi', attachmentKey: 'chat/a.png', sentAt: '2026-11-04T18:00:00.000Z', readAt: null }]),
    );
    const result = await adminMessagesApi.messages('c1', 1);
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe('/api/admin/conversations/c1/messages');
    expect(url.searchParams.get('page')).toBe('1');
    expect(result.content[0]).toMatchObject({ text: 'Hi', attachmentKey: 'chat/a.png' });
  });
});
