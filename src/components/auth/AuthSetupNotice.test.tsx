import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AuthSetupNotice } from './AuthSetupNotice';

describe('AuthSetupNotice', () => {
  it('names the missing settings', () => {
    render(<AuthSetupNotice missing={['VITE_ASGARDEO_CLIENT_ID']} />);
    expect(screen.getByRole('alert').textContent).toContain('VITE_ASGARDEO_CLIENT_ID');
  });

  it('renders nothing when sign in is configured', () => {
    const { container } = render(<AuthSetupNotice missing={[]} />);
    expect(container.firstChild).toBeNull();
  });
});
