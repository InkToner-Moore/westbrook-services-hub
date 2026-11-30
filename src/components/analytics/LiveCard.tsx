// "N people on the sites right now", from the realtime report. Polls every 30 seconds
// while the page is open and visible (react-query pauses polling in a hidden tab).
import { useQuery } from '@tanstack/react-query';
import { fetchRealtimeReport, AnalyticsError } from '@/lib/siteAnalytics';
import { Skeleton } from './parts';

export function LiveCard({ enabled }: { enabled: boolean }) {
  const query = useQuery({
    queryKey: ['site-analytics', 'realtime'],
    queryFn: fetchRealtimeReport,
    enabled,
    refetchInterval: 30_000,
    staleTime: 20_000,
    retry: (count, error) => !(error instanceof AnalyticsError) && count < 1,
  });
  const live = query.data;
  const max = Math.max(1, ...(live?.minutes || [0]));

  return (
    <section className="viz rounded-2xl border border-pub-edge bg-pub-paper p-4 sm:p-5" aria-label="Live visitors">
      {query.isPending ? (
        <Skeleton className="h-[72px]" />
      ) : !live ? (
        <p className="text-[14px] text-pub-muted">Live numbers aren't available right now.</p>
      ) : (
        <div>
          <div className="flex items-center gap-3">
            <span className={`h-3 w-3 shrink-0 rounded-full ${live.total > 0 ? 'viz-pulse bg-pub-open' : 'bg-pub-muted'}`} aria-hidden="true" />
            <p className="text-[17px] text-pub-ink" role="status">
              <span className="font-display text-[28px] font-semibold leading-none">{live.total}</span>{' '}
              {live.total === 1 ? 'person is' : 'people are'} on the sites right now
            </p>
          </div>
          {live.total > 0 && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <p className="text-[12px] font-medium uppercase tracking-wide text-pub-muted">Looking at</p>
                <ul className="mt-1 space-y-0.5 text-[14px] text-pub-ink">
                  {live.pages.slice(0, 3).map((p) => (
                    <li key={p.name} className="flex justify-between gap-3"><span className="truncate">{p.name}</span><span className="tabular-nums text-pub-muted">{p.users}</span></li>
                  ))}
                </ul>
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-medium uppercase tracking-wide text-pub-muted">From</p>
                <ul className="mt-1 space-y-0.5 text-[14px] text-pub-ink">
                  {live.cities.slice(0, 3).map((c) => (
                    <li key={c.city} className="flex justify-between gap-3"><span className="truncate">{c.city}</span><span className="tabular-nums text-pub-muted">{c.users}</span></li>
                  ))}
                  {live.cities.length === 0 && <li className="text-pub-muted">Not known</li>}
                </ul>
              </div>
            </div>
          )}
          {live.total > 0 && (
            <div className="mt-3" aria-hidden="true">
              <div className="flex h-8 items-end gap-0.5">
                {[...live.minutes].reverse().map((v, i) => (
                  <span key={i} className="flex-1 rounded-sm" style={{ height: `${Math.max(v ? 12 : 3, (v / max) * 100)}%`, background: v ? 'var(--viz-1)' : 'var(--pub-edge)' }} />
                ))}
              </div>
              <p className="mt-1 flex justify-between text-[11px] text-pub-muted"><span>30 minutes ago</span><span>Now</span></p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
