import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CompleteSessionDialog } from './CompleteSessionDialog';

const renderDialog = (props: Partial<Parameters<typeof CompleteSessionDialog>[0]> = {}) => {
  const onSubmit = vi.fn();
  render(<CompleteSessionDialog studentName="Kasun" saving={false} onClose={vi.fn()} onSubmit={onSubmit} {...props} />);
  return { onSubmit };
};

describe('CompleteSessionDialog', () => {
  it('requires notes before marking the session done', () => {
    const { onSubmit } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: /mark as done/i }));
    expect(screen.getByText(/write a few notes/i)).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends the trimmed notes', () => {
    const { onSubmit } = renderDialog();
    fireEvent.change(screen.getByLabelText(/notes for the student/i), { target: { value: '  Practise STAR answers.  ' } });
    fireEvent.click(screen.getByRole('button', { name: /mark as done/i }));
    expect(onSubmit).toHaveBeenCalledWith('Practise STAR answers.');
  });

  it('shows why the save failed', () => {
    renderDialog({ saveError: 'Session has not started' });
    expect(screen.getByRole('alert').textContent).toMatch(/session has not started/i);
  });
});
