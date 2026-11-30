// Analytics: who visits inktonermoore.ca and the studio site, where they came from
// and what they did. Manager only: the worker (proxy/src/analytics.js) refuses a
// session without the manager claim, so this page is a view, not the gate.
// The tabs live in src/components/analytics/.
import { useState, type ReactNode } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { BarChart3, Lock, RefreshCw } from 'lucide-react';
import StaffLayout from '@/components/StaffLayout';
import { SegmentedTabs } from '@/components/shell/ToolPage';
import { useFormClasses } from '@/components/shell/FormKit';
import { Button } from '@/components/ui/button';
import { useManagerMode } from '@/contexts/ManagerModeContext';
import { AnalyticsError, fetchAnalyticsReport, type AnalyticsRange } from '@/lib/siteAnalytics';
import { AudienceTab } from '@/components/analytics/AudienceTab';
import { BehaviourTab } from '@/components/analytics/BehaviourTab';
import { LiveCard } from '@/components/analytics/LiveCard';
import { OverviewTab } from '@/components/analytics/OverviewTab';
import { ReportSkeleton } from '@/components/analytics/parts';
import { SearchTab } from '@/components/analytics/SearchTab';

const RANGE_LABELS: Record<AnalyticsRange, string> = { today: 'Today', '7d': '7 days', '28d': '28 days', '90d': '90 days' };

type Section = 'overview' | 'audience' | 'behaviour' | 'search';
const SECTIONS: { value: Section; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'audience', label: 'Audience' },
  { value: 'behaviour', label: 'Behaviour' },
  { value: 'search', label: 'Search' },
];

const ERROR_TEXT: Record<string, string> = {
  not_connected: "Analytics isn't connected to Google yet. Once the shop's Google account gives the server access, the numbers show up here.",
  no_access: "Google hasn't given the server access to Analytics yet.",
  manager_only: 'This needs the manager sign in.',
  not_signed_in: 'Sign in again to see analytics.',
  offline: "Couldn't reach the server. Check the connection and try again.",
  not_configured: "Analytics isn't set up on this copy of the app.",
};

const StaffAnalytics = () => {
  const { isManager, promptUnlock, loading: managerLoading } = useManagerMode();
  const fc = useFormClasses();
  const [range, setRange] = useState<AnalyticsRange>('7d');
  const [section, setSection] = useState<Section>('overview');
  const query = useQuery({
    queryKey: ['site-analytics', range],
    queryFn: () => fetchAnalyticsReport(range),
    enabled: isManager,
    staleTime: 5 * 60 * 1000,
    // Hold the last numbers (dimmed) while another period loads, so nothing jumps.
    placeholderData: keepPreviousData,
    retry: (count, error) => !(error instanceof AnalyticsError) && count < 2,
  });
  const code = query.error instanceof AnalyticsError ? query.error.code : query.error ? 'failed' : '';
  const data = query.data;

  let content: ReactNode;
  if (!isManager) {
    content = (
      <div className="rounded-xl border border-pub-edge bg-pub-paper p-5 text-center sm:p-8">
        <Lock className="mx-auto h-6 w-6 text-pub-muted" strokeWidth={1.6} />
        <p className="mt-3 text-[17px] font-semibold text-pub-ink">Manager only</p>
        <p className="mt-1 text-[15px] text-pub-muted">Website visitors, calls and Google searches.</p>
        <div className="mt-4 flex justify-center">
          <Button className={fc.primary} disabled={managerLoading}
            onClick={() => promptUnlock({ reason: 'Analytics is for managers.' })}>
            Manager sign in
          </Button>
        </div>
      </div>
    );
  } else {
    let body: ReactNode;
    if (code && !data) {
      body = (
        <div className="rounded-xl border border-pub-edge bg-pub-paper p-5" role="alert">
          <p className="text-[15px] text-pub-ink">{ERROR_TEXT[code] || "Couldn't load analytics just now."}</p>
          <div className="mt-4">
            {code === 'manager_only' ? (
              <Button className={fc.secondary} onClick={() => promptUnlock()}>Manager sign in</Button>
            ) : (
              <Button className={fc.secondary} onClick={() => void query.refetch()}>Try again</Button>
            )}
          </div>
        </div>
      );
    } else if (!data) {
      body = <ReportSkeleton />;
    } else {
      body = (
        <div className={`transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`} aria-busy={query.isPlaceholderData}>
          <div role="tabpanel" id={`analytics-panel-${section}`} aria-labelledby={`analytics-tab-${section}`}>
            {section === 'overview' && <OverviewTab data={data} />}
            {section === 'audience' && <AudienceTab data={data} />}
            {section === 'behaviour' && <BehaviourTab data={data} />}
            {section === 'search' && <SearchTab search={data.search} range={data.range} />}
          </div>
          {data.partial && (
            <p className="mt-3 text-[13px] text-pub-muted">Some of Google's numbers didn't load, so a few sections may look empty. Try again in a minute.</p>
          )}
          <p className="mt-4 text-[12px] text-pub-muted">
            {data.from === data.to ? data.to : `${data.from} to ${data.to}`}. New visits can take a few hours to show
            up. Updated {new Date(data.generatedAt).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })}
          </p>
        </div>
      );
    }
    content = (
      <div className="space-y-3 sm:space-y-4">
        <LiveCard enabled={isManager} />
        <SegmentedTabs<Section> label="Section" idBase="analytics" value={section} onChange={setSection} options={SECTIONS} />
        {body}
      </div>
    );
  }

  return (
    <StaffLayout
      tool="analytics"
      title="Analytics"
      subtitle="Who visits the websites and what they do"
      icon={BarChart3}
      iconColor="text-pub-ink"
      backTo="/staff/ai"
      backLabel="Back"
      actions={isManager && data ? (
        <Button className={`min-h-11 ${fc.ghost}`} aria-label="Refresh" disabled={query.isFetching}
          onClick={() => void query.refetch()}>
          <RefreshCw className={`h-4 w-4 ${query.isFetching ? 'animate-spin' : ''}`} />
        </Button>
      ) : undefined}
      tabs={isManager ? (
        <SegmentedTabs<AnalyticsRange>
          label="Period"
          value={range}
          onChange={setRange}
          options={(Object.keys(RANGE_LABELS) as AnalyticsRange[]).map((value) => ({ value, label: RANGE_LABELS[value] }))}
        />
      ) : undefined}
    >
      {content}
    </StaffLayout>
  );
};

export default StaffAnalytics;
