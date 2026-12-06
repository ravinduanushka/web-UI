import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DataTable } from './DataTable';

const rows = [
  { id: 'a', name: 'Kasun', amount: 2500 },
  { id: 'b', name: 'Nimal', amount: 4000 },
];
const columns = [
  { key: 'name', header: 'Name', cell: (r: (typeof rows)[number]) => r.name },
  { key: 'amount', header: 'Amount', cell: (r: (typeof rows)[number]) => `LKR ${r.amount}` },
];

describe('DataTable', () => {
  it('renders a captioned table with a header per column and a row per item', () => {
    render(<DataTable caption="Payments" columns={columns} rows={rows} rowKey={(r) => r.id} />);
    const table = screen.getByRole('table', { hidden: true });
    expect(within(table).getAllByRole('columnheader', { hidden: true }).map((h) => h.textContent)).toEqual(['Name', 'Amount']);
    expect(within(table).getAllByRole('row', { hidden: true })).toHaveLength(3);
  });

  it('also lists each row as label and value pairs for phones', () => {
    render(<DataTable caption="Payments" columns={columns} rows={rows} rowKey={(r) => r.id} />);
    const cards = within(screen.getByRole('list', { name: 'Payments' })).getAllByRole('listitem');
    expect(cards).toHaveLength(2);
    expect(cards[1].textContent).toBe('NameNimalAmountLKR 4000');
  });
});
