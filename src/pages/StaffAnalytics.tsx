// Analytics: who visits inktonermoore.ca and the studio site, where they came from
// and what they did. Manager only: the worker (proxy/src/analytics.js) refuses a
// session without the manager claim, so this page is a view, not the gate.
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Lock, RefreshCw } from 'lucide-react';
import StaffLayout from '@/components/StaffLayout';
import { SegmentedTabs } from '@/components/shell/ToolPage';
import { FormSection, useFormClasses } from '@/components/shell/FormKit';
import { Button } from '@/components/ui/button';
import { useManagerMode } from '@/contexts/ManagerModeContext';
import {
  AnalyticsError, fetchAnalyticsReport, type AnalyticsRange, type AnalyticsReport, type SearchSummary,
} from '@/lib/siteAnalytics';

const RANGE_LABELS: Record<AnalyticsRange, string> = { today: 'Today', '7d': '7 days', '28d': '28 days' };

const HOST_LABELS: Record<string, string> = {
  'inktonermoore.ca': 'Shop site',
  'studio.inktonermoore.ca': 'Studio site',
};

// GA4's default channel groups, in the shop's words.
const CHANNEL_LABELS: Record<string, string> = {
  'Organic Search': 'Search (Google, Bing)',
  Direct: 'Direct (typed, bookmarked, QR)',
  'Organic Social': 'Social media',
  Referral: 'Other websites',
  'Organic Maps': 'Google Maps',
  Email: 'Email',
  Unassigned: 'Unknown',
};

const ERROR_TEXT: Record<string, string> = {
  not_connected: "Analytics isn't connected to Google yet. Once the shop's Google account gives the server access, the numbers show up here.",
  no_access: "Google hasn't given the server access to Analytics yet.",
  manager_only: 'This needs the manager sign in.',
  not_signed_in: 'Sign in again to see analytics.',
  offline: "Couldn't reach the server. Check the connection and try again.",
  not_configured: "Analytics isn't set up on this copy of the app.",
};

const fmt = (n: number) => n.toLocaleString('en-CA');

// One row of a ranked list: label, a single-hue bar scaled to the list's largest
// value, and the number in text ink.
function BarRow({ label, sub, value, max }: { label: string; sub?: string; value: number; max: number }) {
  const width = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <li className="py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-[15px] text-pub-ink">
          {label}
          {sub && <span className="ml-2 text-[13px] text-pub-muted">{sub}</span>}
        </span>
        <span className="shrink-0 font-mono text-[15px] tabular-nums text-pub-ink">{fmt(value)}</span>
      </div>
      <div className="mt-1.5 h-2 rounded-full bg-pub-sunk" aria-hidden="true">
        {width > 0 && <div className="h-2 rounded-full bg-pub-accent" style={{ width: `${width}%` }} />}
      </div>
    </li>
  );
}

function BarList({ rows, empty }: { rows: { key: string; label: string; sub?: string; value: number }[]; empty: string }) {
  if (rows.length === 0 || rows.every((r) => r.value === 0)) {
    return <p className="text-[15px] text-pub-muted">{empty}</p>;
  }
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <ul className="divide-y divide-pub-edge">
      {rows.map((r) => <BarRow key={r.key} label={r.label} sub={r.sub} value={r.value} max={max} />)}
    </ul>
  );
}

function Stat({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="rounded-xl border border-pub-edge bg-pub-paper p-3 sm:p-4">
      <p className="text-[13px] font-medium text-pub-muted">{label}</p>
      <p className="mt-1 font-display text-[28px] font-semibold leading-none tabular-nums text-pub-ink sm:text-[34px]">
        {fmt(value)}
      </p>
      {note && <p className="mt-1.5 text-[12px] text-pub-muted">{note}</p>}
    </div>
  );
}

function SearchSection({ search, range }: { search: AnalyticsReport['search']; range: AnalyticsRange }) {
  if ('error' in search) {
    return (
      <FormSection title="Google search" description="From Search Console">
        <p className="text-[15px] text-pub-muted">
          {search.error === 'no_access'
            ? "Search Console hasn't given the server access yet."
            : "Couldn't load Search Console just now."}
        </p>
      </FormSection>
    );
  }
  const s = search as SearchSummary;
  return (
    <FormSection title="Google search"
      description={`From Search Console. Google's numbers run 2 to 3 days behind${range === 'today' ? ', so today is often empty' : ''}.`}>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Stat label="Clicks" value={s.clicks} />
        <Stat label="Seen in results" value={s.impressions} />
        <div className="rounded-xl border border-pub-edge bg-pub-paper p-3 sm:p-4">
          <p className="text-[13px] font-medium text-pub-muted">Avg. position</p>
          <p className="mt-1 font-display text-[28px] font-semibold leading-none tabular-nums text-pub-ink sm:text-[34px]">
            {s.impressions ? s.position.toFixed(1) : 'None'}
          </p>
        </div>
      </div>
      <h4 className="mt-4 text-[15px] font-semibold text-pub-ink">What people searched</h4>
      <BarList
        empty="No searches in this period yet."
        rows={s.queries.map((q) => ({
          key: q.query,
          label: q.query,
          sub: `${fmt(q.impressions)} seen`,
          value: q.clicks,
        }))}
      />
      {s.queries.length > 0 && <p className="mt-1 text-[12px] text-pub-muted">Bars show clicks.</p>}
    </FormSection>
  );
}

function Report({ data, range }: { data: AnalyticsReport; range: AnalyticsRange }) {
  const a = data.actions;
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <Stat label="Visitors" value={data.totals.users} note={`${fmt(data.totals.newUsers)} new`} />
        <Stat label="Page views" value={data.totals.views} />
        <Stat label="Calls" value={a.calls} note="Tapped the phone number" />
        <Stat label="Directions" value={a.directions} note="Opened the map" />
      </div>

      <FormSection title="What visitors did">
        <BarList
          empty="Nothing tapped in this period yet."
          rows={[
            { key: 'parcel', label: 'Tracked a parcel', value: a.parcelLookups },
            { key: 'refill', label: 'Checked a refill', value: a.refillChecks },
            { key: 'calls', label: 'Tapped to call', value: a.calls },
            { key: 'directions', label: 'Opened directions', value: a.directions },
            { key: 'emails', label: 'Tapped to email', value: a.emails },
          ].sort((x, y) => y.value - x.value)}
        />
        {a.contactTotal > a.calls + a.emails + a.directions && (
          <p className="mt-1 text-[12px] text-pub-muted">
            Plus {fmt(a.contactTotal - a.calls - a.emails - a.directions)} contact taps from before calls, emails and
            directions were counted apart.
          </p>
        )}
      </FormSection>

      <FormSection title="Shop site and studio" description="Visitors on each site">
        <BarList
          empty="No visitors in this period yet."
          rows={data.hosts.map((h) => ({
            key: h.host,
            label: HOST_LABELS[h.host] || h.host,
            sub: `${fmt(h.views)} views`,
            value: h.users,
          }))}
        />
      </FormSection>

      <FormSection title="Where visitors came from" description="Visits by source">
        <BarList
          empty="No visits in this period yet."
          rows={data.channels.map((c) => ({
            key: c.channel,
            label: CHANNEL_LABELS[c.channel] || c.channel,
            value: c.sessions,
          }))}
        />
      </FormSection>

      <FormSection title="Top pages" description="Page views">
        <BarList
          empty="No page views in this period yet."
          rows={data.pages.map((p) => ({
            key: `${p.host}${p.path}`,
            label: p.path === '/' ? 'Home page' : p.path,
            sub: HOST_LABELS[p.host] || p.host,
            value: p.views,
          }))}
        />
      </FormSection>

      <SearchSection search={data.search} range={range} />

      <p className="text-[12px] text-pub-muted">
        {data.from === data.to ? data.to : `${data.from} to ${data.to}`}. New visits can take a few hours to show
        up. Updated {new Date(data.generatedAt).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })}
      </p>
    </div>
  );
}

const StaffAnalytics = () => {
  const { isManager, promptUnlock, loading: managerLoading } = useManagerMode();
  const fc = useFormClasses();
  const [range, setRange] = useState<AnalyticsRange>('7d');
  const query = useQuery({
    queryKey: ['site-analytics', range],
    queryFn: () => fetchAnalyticsReport(range),
    enabled: isManager,
    staleTime: 5 * 60 * 1000,
    retry: (count, error) => !(error instanceof AnalyticsError) && count < 2,
  });
  const code = query.error instanceof AnalyticsError ? query.error.code : query.error ? 'failed' : '';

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
  } else if (query.isPending) {
    content = <p className="py-8 text-center text-[15px] text-pub-muted" role="status">Loading the numbers…</p>;
  } else if (code) {
    content = (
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
  } else if (query.data) {
    content = <Report data={query.data} range={range} />;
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
      actions={isManager && query.data ? (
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
