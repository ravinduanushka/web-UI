import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { AdminChatMessage, AdminChatParticipant } from '@/types';
import { AdminMessageThread } from './AdminMessageThread';

const participants: AdminChatParticipant[] = [
  { id: 'u-s', name: 'Kasun Fernando', role: 'STUDENT', email: 'kasun@example.com' },
  { id: 'u-m', name: 'Nimal Silva', role: 'MENTOR', email: 'nimal@example.com' },
];

const message = (patch: Partial<AdminChatMessage>): AdminChatMessage => ({
  id: 'm1', senderId: 'u-s', text: 'Hello', attachmentKey: null, sentAt: '2026-11-04T18:00:00.000Z', readAt: null, ...patch,
});

function renderThread(messages: AdminChatMessage[]) {
  render(
    <MemoryRouter>
      <AdminMessageThread
        participants={participants}
        messages={messages}
        userPath={(id) => `/admin/messages?userId=${id}`}
        onBack={() => {}}
        renderAttachment={(key) => <span>attachment {key}</span>}
      />
    </MemoryRouter>,
  );
}

describe('AdminMessageThread', () => {
  it('names each sender from the participants and has no way to reply', () => {
    renderThread([message({ id: 'm1' }), message({ id: 'm2', senderId: 'u-m', text: 'Hi Kasun', readAt: '2026-11-04T18:05:00.000Z' })]);
    expect(screen.getAllByText(/Kasun Fernando/).length).toBeGreaterThan(1);
    expect(screen.getByText('Hi Kasun')).toBeTruthy();
    expect(screen.getByText(/Not read yet/)).toBeTruthy();
    expect(screen.getByText(/Read 4 Nov/)).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('shows attachments and senders that are not in the chat any more', () => {
    renderThread([message({ senderId: 'u-x', text: '', attachmentKey: 'chat/a.png' })]);
    expect(screen.getByText('attachment chat/a.png')).toBeTruthy();
    expect(screen.getByText('Unknown sender')).toBeTruthy();
  });
});
