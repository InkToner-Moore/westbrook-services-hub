import type { AnalyticsReport } from '@/lib/siteAnalytics';
import { Heatmap } from './Heatmap';
import { Card, EmptyNote, RankList, StatTile } from './parts';
import { CHANNEL_LABELS, duration, fmt, HOST_LABELS, pageLabel, pct } from './format';

function sourceLabel(source: string, medium: string): string {
  if (source === '(direct)') return 'Direct';
  if (medium === 'organic') return `${source[0].toUpperCase()}${source.slice(1)} search`;
  if (medium === '(none)' || medium === '(not set)') return source;
  return `${source} (${medium})`;
}

export function BehaviourTab({ data }: { data: AnalyticsReport }) {
  const e = data.engagement.current;
  const p = data.engagement.previous;
  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        <StatTile label="Time per visit" current={e.avgSessionSeconds} previous={p.avgSessionSeconds} format={duration} />
        <StatTile label="Time per visitor" current={e.engagementSecondsPerUser} previous={p.engagementSecondsPerUser} format={duration} />
        <StatTile label="Pages per visit" current={e.viewsPerSession} previous={p.viewsPerSession} format={(n) => n.toFixed(1)} />
        <StatTile label="Stayed and looked" current={e.engagementRate} previous={p.engagementRate} format={(n) => pct(n)} />
        <StatTile label="Left right away" current={e.bounceRate} previous={p.bounceRate} upIsGood={false} format={(n) => pct(n)} />
        <StatTile label="Good visits" current={e.engagedSessions} previous={p.engagedSessions} />
      </div>

      <Card title="When people visit" description="Visits by weekday and hour, Calgary time">
        <Heatmap cells={data.heatmap.cells} max={data.heatmap.max} />
      </Card>

      <Card title="Where visits start" description="The first page a visit opened">
        <RankList empty="No visits in this period yet."
          rows={data.landingPages.map((l) => ({
            key: `${l.host}${l.path}`,
            label: pageLabel(l.path),
            sub: `${HOST_LABELS[l.host] || l.host}, ${pct(l.engagementRate)} stayed`,
            value: l.sessions,
          }))} />
        <p className="mt-2 text-[12px] text-pub-muted">
          Where visits end isn't available. Google doesn't share exit pages, so none are shown rather than guessed.
        </p>
      </Card>

      <Card title="Top pages" description="Page views">
        <RankList empty="No page views in this period yet."
          rows={data.pages.map((x) => ({ key: `${x.host}${x.path}`, label: pageLabel(x.path), sub: HOST_LABELS[x.host] || x.host, value: x.views }))} />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <Card title="Where visitors came from" description="Visits by kind of source">
          <RankList empty="No visits in this period yet."
            rows={data.channels.map((c) => ({ key: c.channel, label: CHANNEL_LABELS[c.channel] || c.channel, value: c.sessions }))} />
        </Card>
        <Card title="Websites and searches" description="The exact sources">
          <RankList empty="No visits in this period yet."
            rows={data.sources.map((s) => ({ key: `${s.source}/${s.medium}`, label: sourceLabel(s.source, s.medium), value: s.sessions }))} />
        </Card>
      </div>

      <Card title="Campaigns" description="Links, posters or QR codes with a campaign tag">
        {data.campaigns.length === 0
          ? <EmptyNote>No tagged campaigns yet. When a link carries a campaign name, its visits show here.</EmptyNote>
          : <RankList empty="" rows={data.campaigns.map((c) => ({ key: c.campaign, label: c.campaign, value: c.sessions }))} />}
      </Card>
      <p className="text-[12px] text-pub-muted">{fmt(data.totals.sessions)} visits in this period.</p>
    </div>
  );
}
