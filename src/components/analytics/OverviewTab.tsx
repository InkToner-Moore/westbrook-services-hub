import { useState } from 'react';
import { SegmentedTabs } from '@/components/shell/ToolPage';
import type { AnalyticsReport } from '@/lib/siteAnalytics';
import { Funnel } from './Funnel';
import { TrendChart } from './TrendChart';
import { Card, RankList, StatTile } from './parts';
import { eventLabel, fmt, HOST_LABELS, isAutomaticEvent, trendLabels } from './format';

const REACH_OUT = ['call_click', 'email_click', 'directions_click', 'contact_click', 'contact_submit', 'quote_click'];
type Metric = 'users' | 'sessions' | 'views';
const METRICS: { value: Metric; label: string; name: string }[] = [
  { value: 'users', label: 'Visitors', name: 'Visitors' },
  { value: 'sessions', label: 'Visits', name: 'Visits' },
  { value: 'views', label: 'Page views', name: 'Page views' },
];

export function OverviewTab({ data }: { data: AnalyticsReport }) {
  const [metric, setMetric] = useState<Metric>('users');
  const [allEvents, setAllEvents] = useState(false);
  const t = data.trend;
  const sum = (names: string[], key: 'count' | 'previousCount') =>
    data.events.filter((e) => names.includes(e.name)).reduce((a, e) => a + e[key], 0);
  const events = data.events.filter((e) => !isAutomaticEvent(e.name) && e.count > 0).sort((a, b) => b.count - a.count);
  const labels = trendLabels(t.granularity);
  const name = METRICS.find((m) => m.value === metric)!.name;
  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <StatTile label="Visitors" current={data.totals.users} previous={data.previous.users} />
        <StatTile label="Visits" current={data.totals.sessions} previous={data.previous.sessions} />
        <StatTile label="Page views" current={data.totals.views} previous={data.previous.views} />
        <StatTile label="Reached out" current={sum(REACH_OUT, 'count')} previous={sum(REACH_OUT, 'previousCount')} />
      </div>
      <p className="-mt-1 text-[12px] text-pub-muted">
        Compared with the same length of time before ({data.previousFrom === data.previousTo ? data.previousTo : `${data.previousFrom} to ${data.previousTo}`}).
        Reached out counts calls, emails, directions and price requests.
      </p>

      <Card title={name} description={t.granularity === 'hour' ? 'By hour, today and yesterday' : 'By day'}
        action={(
          <SegmentedTabs<Metric> size="sm" label="What to chart" value={metric} onChange={setMetric}
            options={METRICS.map(({ value, label }) => ({ value, label }))} />
        )}>
        <TrendChart labels={t.labels} previousLabels={t.previousLabels} current={t.current[metric]} previous={t.previous[metric]}
          metric={name} axisLabel={labels.axisLabel} tipLabel={labels.tipLabel}
          currentName={t.granularity === 'hour' ? 'Today' : 'This period'} previousName={t.granularity === 'hour' ? 'Yesterday' : 'Before'} />
      </Card>

      <Card title="From visit to the shop's door" description="People, step by step">
        <Funnel steps={data.funnel} />
      </Card>

      <Card title="What visitors did" description="Taps and checks on the sites">
        <RankList empty="Nothing tapped in this period yet."
          rows={(allEvents ? events : events.slice(0, 10)).map((e) => ({ key: e.name, label: eventLabel(e.name), value: e.count }))} />
        {events.length > 10 && (
          <button type="button" onClick={() => setAllEvents(!allEvents)}
            className="mt-2 min-h-11 text-[14px] font-medium text-pub-ink underline underline-offset-4">
            {allEvents ? 'Show fewer' : `Show all ${events.length}`}
          </button>
        )}
      </Card>

      <Card title="Shop site and studio" description="Visitors on each site">
        <RankList empty="No visitors in this period yet."
          rows={data.hosts.map((h) => ({ key: h.host, label: HOST_LABELS[h.host] || h.host, sub: `${fmt(h.views)} views`, value: h.users }))} />
      </Card>
    </div>
  );
}
