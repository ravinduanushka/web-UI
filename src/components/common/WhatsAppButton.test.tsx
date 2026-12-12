import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { whatsappUrl } from '@/lib/whatsapp';
import { WhatsAppButton } from './WhatsAppButton';

describe('WhatsAppButton', () => {
  it('opens the MentorConnect WhatsApp chat in a new tab', () => {
    render(<WhatsAppButton />);
    const link = screen.getByRole('link', { name: /chat with us on whatsapp/i });
    expect(link.getAttribute('href')).toBe(whatsappUrl());
    expect(link.getAttribute('href')).toContain('https://wa.me/94787830737?text=');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
