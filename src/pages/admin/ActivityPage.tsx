import { useState } from 'react';
import { format } from 'date-fns';
import { History, SearchX } from 'lucide-react';
import type { AdminRange } from '@/types';
import { Select } from '@/components/ui/Select';
import { AsyncContent } from '@/components/common/AsyncContent';
import { DataTable } from '@/components/common/DataTable';
import { DownloadCsvButton } from '@/components/common/DownloadCsvButton';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatCard } from '@/components/common/StatCard';
import { RangeSelect } from '@/components/admin/RangeSelect';
import { ResultCount } from '@/components/admin/ResultCount';
import { activityColumns } from '@/components/admin/adminColumns';
import { useAdminActivity } from '@/data/adminInsights';
import { ACTIVITY_ACTION_FILTERS } from '@/config/options';
import { toCsv } from '@/lib/adminInsights';
import { activityCsv } from '@/lib/adminCsv';
import { paths } from '@/app/paths';

// sign-ins and other key actions across the platform, newest first
export default function ActivityPage() {
  const [range, setRange] = useState<AdminRange>('7d');
  const [group, setGroup] = useState('ALL');
  const [query, setQuery] = useState('');
  const activity = useAdminActivity({ range, action: group });
  const q = query.trim().toLowerCase();
  const shown = (activity.data?.items ?? []).filter(
    (a) => !q || a.userName.toLowerCase().includes(q) || (a.userEmail ?? '').toLowerCase().includes(q),
  );

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Activity"
        description="Who signed in and what they did"
        actions={
          <DownloadCsvButton
            fileName={`activity-${range}-${format(new Date(), 'yyyy-MM-dd')}`}
            buildCsv={() => toCsv(activityCsv, shown)}
            disabled={shown.length === 0}
          />
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput
          label="Search activity"
          placeholder="Search by name or email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          containerClassName="flex-1"
        />
        <Select aria-label="Filter by activity" placeholder="Activity" options={ACTIVITY_ACTION_FILTERS} value={group} onValueChange={setGroup} className="sm:w-52" />
        <RangeSelect value={range} onChange={setRange} />
      </div>

      <AsyncContent query={activity} loading={<ListSkeleton rows={6} rowClassName="h-12" />}>
        {({ items, total }) => {
          if (items.length === 0) return <EmptyState icon={History} title="No activity in this range" description="Try a longer date range or another kind of activity." />;
          const signIns = items.filter((a) => a.action === 'LOGIN');
          const people = new Set(signIns.map((a) => a.userId)).size;
          // counts are only exact when the whole range fits in one page
          const exact = items.length >= total;
          return (
            <>
              {exact && (
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <StatCard label="Sign-ins" value={signIns.length} hint="in this range" />
                  <StatCard label="People who signed in" value={people} hint="in this range" />
                </div>
              )}
              {shown.length === 0 ? (
                <EmptyState icon={SearchX} title="No activity matches" description="Try a different name or email." />
              ) : (
                <>
                  <ResultCount shown={items.length} total={total} noun="events" matching={q ? shown.length : undefined} />
                  <DataTable caption="Activity" columns={activityColumns(paths.admin.user)} rows={shown} rowKey={(a) => a.id} />
                </>
              )}
            </>
          );
        }}
      </AsyncContent>
    </div>
  );
}
