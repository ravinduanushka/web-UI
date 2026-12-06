import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { BarChart } from './BarChart';

const points = [
  { label: '1 Dec', value: 2 },
  { label: '2 Dec', value: 5 },
  { label: '3 Dec', value: 0 },
];

describe('BarChart', () => {
  it('summarises the total and the peak for screen readers', () => {
    render(<BarChart title="New sign-ups" points={points} formatValue={String} />);
    expect(screen.getByRole('img', { name: 'New sign-ups: total 7, highest 5 on 2 Dec' })).toBeTruthy();
  });

  it('shows the exact numbers as a table on request', async () => {
    render(<BarChart title="New sign-ups" points={points} formatValue={String} />);
    await userEvent.click(screen.getByRole('button', { name: 'Show as table' }));
    expect(screen.getByRole('table', { name: 'New sign-ups' })).toBeTruthy();
    expect(screen.getAllByRole('row')).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Show chart' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('says so when the period has nothing in it', () => {
    render(<BarChart title="Revenue" points={[{ label: '1 Dec', value: 0 }]} formatValue={String} />);
    expect(screen.getByText('Nothing in this period.')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });
});
