import { useState } from 'react';
import { format } from 'date-fns';
import { CalendarX, SearchX } from 'lucide-react';
import type { AdminRange } from '@/types';
import { Select } from '@/components/ui/Select';
import { AsyncContent } from '@/components/common/AsyncContent';
import { DataTable } from '@/components/common/DataTable';
import { DownloadCsvButton } from '@/components/common/DownloadCsvButton';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { RangeSelect } from '@/components/admin/RangeSelect';
import { ResultCount } from '@/components/admin/ResultCount';
import { bookingColumns } from '@/components/admin/adminColumns';
import { useAdminBookings } from '@/data/adminInsights';
import { toCsv } from '@/lib/adminInsights';
import { bookingCsv } from '@/lib/adminCsv';
import { adminBookingStatusMeta } from '@/lib/status';
import { paths } from '@/app/paths';

const STATUS_FILTERS = [
  { value: 'ALL', label: 'Any status' },
  ...Object.entries(adminBookingStatusMeta).map(([value, meta]) => ({ value, label: meta.label })),
];

// every booking on the platform with its people, times, payment and meeting
export default function AdminSessionsPage() {
  const [range, setRange] = useState<AdminRange>('30d');
  const [status, setStatus] = useState('ALL');
  const [query, setQuery] = useState('');
  const bookings = useAdminBookings({ range, status });
  const q = query.trim().toLowerCase();
  const shown = (bookings.data?.items ?? []).filter(
    (b) => !q || [b.studentName, b.studentEmail, b.mentorName, b.mentorEmail, b.topic].some((v) => v.toLowerCase().includes(q)),
  );

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Sessions"
        description="Every booking with its times, people, payment and meeting"
        actions={
          <DownloadCsvButton
            fileName={`sessions-${range}-${format(new Date(), 'yyyy-MM-dd')}`}
            buildCsv={() => toCsv(bookingCsv, shown)}
            disabled={shown.length === 0}
          />
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput
          label="Search sessions"
          placeholder="Search by student, mentor or topic"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          containerClassName="flex-1"
        />
        <Select aria-label="Filter by status" placeholder="Status" options={STATUS_FILTERS} value={status} onValueChange={setStatus} className="sm:w-44" />
        <RangeSelect value={range} onChange={setRange} />
      </div>

      <AsyncContent query={bookings} loading={<ListSkeleton rows={5} rowClassName="h-16" />}>
        {({ items, total }) =>
          items.length === 0 ? (
            <EmptyState icon={CalendarX} title="No sessions in this range" description="Try a longer date range or another status." />
          ) : shown.length === 0 ? (
            <EmptyState icon={SearchX} title="No sessions match" description="Try a different name, email or topic." />
          ) : (
            <>
              <ResultCount shown={items.length} total={total} noun="sessions" matching={q ? shown.length : undefined} />
              <DataTable caption="Sessions" columns={bookingColumns(paths.admin.user)} rows={shown} rowKey={(b) => b.id} />
            </>
          )
        }
      </AsyncContent>
    </div>
  );
}
