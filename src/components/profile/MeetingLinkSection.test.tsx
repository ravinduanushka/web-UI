import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MeetingLinkSection } from './MeetingLinkSection';

const link = { url: 'https://zoom.us/j/1', updatedAt: '2026-11-01T08:00:00Z' };

const renderSection = (props: Partial<Parameters<typeof MeetingLinkSection>[0]> = {}) => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<MeetingLinkSection link={link} studentsInWindow={0} saving={false} onSave={onSave} {...props} />);
  return { onSave, input: screen.getByLabelText(/your meeting link/i) };
};

describe('MeetingLinkSection', () => {
  it('saves a new link and confirms only after the save resolves', async () => {
    const { onSave, input } = renderSection();
    fireEvent.change(input, { target: { value: ' https://meet.google.com/abc-defg-hij ' } });
    fireEvent.click(screen.getByRole('button', { name: /save link/i }));
    await waitFor(() => expect(screen.getByText(/meeting link saved/i)).toBeTruthy());
    expect(onSave).toHaveBeenCalledWith('https://meet.google.com/abc-defg-hij');
  });

  it('refuses a link without https', () => {
    const { onSave, input } = renderSection();
    fireEvent.change(input, { target: { value: 'meet.google.com/abc' } });
    fireEvent.click(screen.getByRole('button', { name: /save link/i }));
    expect(screen.getByText(/starting with https/i)).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('warns that students with a session in the last hour are alerted', () => {
    const { input } = renderSection({ studentsInWindow: 2 });
    fireEvent.change(input, { target: { value: 'https://zoom.us/j/2' } });
    expect(screen.getByText(/2 students have sessions starting within 1 hour/i)).toBeTruthy();
  });

  it('shows the server reason when the save fails', async () => {
    const { input } = renderSection({ onSave: vi.fn().mockRejectedValue(new Error('Link is too long')) });
    fireEvent.change(input, { target: { value: 'https://zoom.us/j/2' } });
    fireEvent.click(screen.getByRole('button', { name: /save link/i }));
    await waitFor(() => expect(screen.getByText(/link is too long/i)).toBeTruthy());
  });

  it('asks for a link when there is none', () => {
    renderSection({ link: { url: null, updatedAt: null } });
    expect(screen.getByText(/add a link before your first session/i)).toBeTruthy();
  });
});
