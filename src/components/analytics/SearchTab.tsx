import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { AnalyticsReport, SearchSummary } from '@/lib/siteAnalytics';
import { TrendChart } from './TrendChart';
import { Card, EmptyNote, RankList, StatTile } from './parts';
import { dayLabel, fmt, pct } from './format';

const DEVICE: Record<string, string> = { MOBILE: 'Phone', DESKTOP: 'Computer', TABLET: 'Tablet' };
const COUNTRY = (code: string) => {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code.slice(0, 2).toUpperCase()) || code; } catch { return code; }
};
const path = (url: string) => {
  try { const u = new URL(url); return u.pathname === '/' ? `${u.hostname} home` : `${u.hostname}${u.pathname}`; } catch { return url; }
};

type SortKey = 'query' | 'clicks' | 'impressions' | 'ctr' | 'position';

function QueryTable({ queries }: { queries: SearchSummary['queries'] }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'clicks', dir: -1 });
  const rows = useMemo(() => [...queries].sort((a, b) => {
    const x = a[sort.key];
    const y = b[sort.key];
    return (typeof x === 'string' ? x.localeCompare(y as string) : (x as number) - (y as number)) * sort.dir;
  }), [queries, sort]);
  if (queries.length === 0) return <EmptyNote>No searches in this period yet.</EmptyNote>;
  const head = (key: SortKey, label: string, align = 'text-right', width = '') => {
    const on = sort.key === key;
    return (
      <th scope="col" aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'} className={`p-0 font-medium ${align} ${width}`}>
        <button type="button" onClick={() => setSort({ key, dir: on ? (sort.dir === 1 ? -1 : 1) : key === 'query' || key === 'position' ? 1 : -1 })}
          className={`inline-flex min-h-11 w-full items-center gap-0.5 px-1.5 text-[12px] ${align === 'text-right' ? 'justify-end' : 'justify-start'} ${on ? 'text-pub-ink' : 'text-pub-muted'}`}>
          {label}
          {on && (sort.dir === 1 ? <ArrowUp className="h-3 w-3" aria-hidden="true" /> : <ArrowDown className="h-3 w-3" aria-hidden="true" />)}
        </button>
      </th>
    );
  };
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[320px] table-fixed text-[13px]">
        <thead>
          <tr className="border-b border-pub-edge">
            {head('query', 'Search', 'text-left')}
            {head('clicks', 'Clicks', 'text-right', 'w-[14%]')}
            {head('impressions', 'Seen', 'text-right', 'w-[14%]')}
            {head('ctr', 'Click %', 'text-right', 'w-[15%]')}
            {head('position', 'Place', 'text-right', 'w-[13%]')}
          </tr>
        </thead>
        <tbody>
          {rows.map((q) => (
            <tr key={q.query} className="border-b border-pub-edge last:border-0 text-pub-ink">
              <td className="break-words px-2 py-2.5 text-[14px] leading-snug">{q.query}</td>
              <td className="px-1.5 py-2.5 text-right font-mono tabular-nums">{fmt(q.clicks)}</td>
              <td className="px-1.5 py-2.5 text-right font-mono tabular-nums">{fmt(q.impressions)}</td>
              <td className="px-1.5 py-2.5 text-right font-mono tabular-nums">{pct(q.ctr, 1)}</td>
              <td className="px-1.5 py-2.5 text-right font-mono tabular-nums">{q.position.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SearchTab({ search, range }: { search: AnalyticsReport['search']; range: AnalyticsReport['range'] }) {
  if ('error' in search) {
    return (
      <Card title="Google search" description="From Search Console">
        <p className="text-[15px] text-pub-muted">
          {search.error === 'no_access' ? "Search Console hasn't given the server access yet." : "Couldn't load Search Console just now."}
        </p>
      </Card>
    );
  }
  const s = search;
  const prev = s.previous;
  const day = (l: string) => dayLabel(l);
  return (
    <div className="space-y-4 sm:space-y-5">
      <p className="text-[13px] text-pub-muted">
        From Google Search Console. Google's numbers run 2 to 3 days behind{range === 'today' ? ', so today is often empty' : ''}.
      </p>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <StatTile label="Clicks from Google" current={s.clicks} previous={prev?.clicks} />
        <StatTile label="Seen in results" current={s.impressions} previous={prev?.impressions} />
        <StatTile label="Click rate" current={s.ctr} previous={prev?.ctr} format={(n) => pct(n, 1)} />
        <StatTile label="Average place" value={s.impressions ? s.position.toFixed(1) : 'None'}
          current={s.impressions ? s.position : undefined} previous={prev && prev.impressions ? prev.position : undefined}
          upIsGood={false} note="1 is the top of the page" />
      </div>

      {s.trend.labels.length > 1 ? (
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          <Card title="Clicks" description="Visits that came from a Google search">
            <TrendChart height={170} labels={s.trend.labels} previousLabels={s.trend.previousLabels} current={s.trend.clicks}
              previous={s.trend.previousClicks} metric="Clicks" axisLabel={(l) => dayLabel(l, true)} tipLabel={day} />
          </Card>
          <Card title="Seen in results" description="Times the site showed up in a search">
            <TrendChart height={170} labels={s.trend.labels} previousLabels={s.trend.previousLabels} current={s.trend.impressions}
              previous={s.trend.previousImpressions} metric="Seen in results" axisLabel={(l) => dayLabel(l, true)} tipLabel={day} />
          </Card>
        </div>
      ) : (
        <Card title="Over time"><EmptyNote>Pick 7 days or more to see a chart.</EmptyNote></Card>
      )}

      <Card title="What people searched" description="Tap a heading to sort">
        <QueryTable queries={s.queries} />
      </Card>

      <Card title="Pages found in search" description="Clicks by page">
        <RankList empty="No clicks in this period yet."
          rows={s.pages.map((p) => ({ key: p.page, label: path(p.page), sub: `${fmt(p.impressions)} seen`, value: p.clicks }))} />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <Card title="Devices" description="Clicks from search">
          <RankList empty="No clicks in this period yet."
            rows={s.devices.map((d) => ({ key: d.device, label: DEVICE[d.device] || d.device, value: d.clicks }))} />
        </Card>
        <Card title="Countries" description="Clicks from search">
          <RankList empty="No clicks in this period yet."
            rows={s.countries.map((c) => ({ key: c.country, label: COUNTRY(c.country), value: c.clicks }))} />
        </Card>
      </div>
    </div>
  );
}
