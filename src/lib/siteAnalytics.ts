// Website analytics for the manager-only Analytics screen. The worker
// (proxy/src/analytics.js) checks the manager claim on our ID token and reads GA4
// and Search Console server-side; no Google key or token ever reaches the browser.
import { auth } from './firebase';

const PROXY = (import.meta.env.VITE_AI_PROXY_URL as string | undefined)?.replace(/\/$/, '') || '';

export type AnalyticsRange = 'today' | '7d' | '28d' | '90d';

export interface SearchTotals {
  clicks: number;
  impressions: number;
  /** 0 to 1 */
  ctr: number;
  /** Average position, 1 is the top of the page. */
  position: number;
}

export interface SearchSummary extends SearchTotals {
  /** The equal-length period before this one; null if Google did not answer. */
  previous: SearchTotals | null;
  /** Daily values, oldest first, aligned by index with previousLabels. */
  trend: {
    labels: string[];
    previousLabels: string[];
    clicks: number[];
    impressions: number[];
    previousClicks: number[];
    previousImpressions: number[];
  };
  queries: (SearchTotals & { query: string })[];
  pages: (SearchTotals & { page: string })[];
  devices: (SearchTotals & { device: string })[];
  countries: (SearchTotals & { country: string })[];
}

export interface PeriodTotals {
  users: number;
  newUsers: number;
  sessions: number;
  views: number;
}

export interface EngagementStats {
  /** All people who loaded a page, including those who left at once. */
  visitors: number;
  /** 0 to 1 */
  engagementRate: number;
  /** Seconds */
  avgSessionSeconds: number;
  /** Seconds of engaged time per active user. */
  engagementSecondsPerUser: number;
  viewsPerSession: number;
  /** 0 to 1 */
  bounceRate: number;
  engagedSessions: number;
}

export interface TrendSeries {
  users: (number | null)[];
  sessions: (number | null)[];
  views: (number | null)[];
}

export interface TrendData {
  /** Hours for today (labels "00" to "23"), otherwise days (YYYY-MM-DD). */
  granularity: 'hour' | 'day';
  labels: string[];
  previousLabels: string[];
  /** Values line up with labels; a time that has not happened yet is null. */
  current: TrendSeries;
  previous: TrendSeries;
}

export interface SiteEvent {
  name: string;
  count: number;
  users: number;
  previousCount: number;
}

export interface AnalyticsReport {
  range: AnalyticsRange;
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  timeZone: string;
  generatedAt: string;
  totals: PeriodTotals;
  previous: PeriodTotals;
  engagement: { current: EngagementStats; previous: EngagementStats };
  trend: TrendData;
  hosts: { host: string; users: number; views: number }[];
  pages: { host: string; path: string; views: number; users: number }[];
  channels: { channel: string; sessions: number }[];
  actions: {
    calls: number;
    emails: number;
    directions: number;
    contactTotal: number;
    parcelLookups: number;
    refillChecks: number;
  };
  /** Every event the sites sent, so new ones show up without a code change. */
  events: SiteEvent[];
  newVsReturning: { type: string; users: number; sessions: number }[];
  devices: { device: string; users: number; sessions: number }[];
  operatingSystems: { name: string; users: number }[];
  browsers: { name: string; users: number }[];
  geography: { city: string; region: string; country: string; users: number; sessions: number }[];
  landingPages: { host: string; path: string; sessions: number; engagementRate: number }[];
  sources: { source: string; medium: string; sessions: number }[];
  campaigns: { campaign: string; sessions: number }[];
  /** cells[dayOfWeek][hour] sessions, Sunday is 0, Calgary time. */
  heatmap: { cells: number[][]; max: number };
  funnel: { key: 'visited' | 'engaged' | 'acted' | 'contacted'; label: string; users: number }[];
  /** True when an optional group of Google reports failed and those parts are empty. */
  partial: boolean;
  search: SearchSummary | { error: string };
}

export interface RealtimeReport {
  range: 'realtime';
  generatedAt: string;
  total: number;
  pages: { name: string; users: number }[];
  devices: { device: string; users: number }[];
  cities: { city: string; users: number }[];
  /** Active users per minute, index 0 is this minute, 29 is thirty minutes ago. */
  minutes: number[];
}

// The worker's error codes, as the page words them.
export class AnalyticsError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

async function post<T>(range: AnalyticsRange | 'realtime'): Promise<T> {
  if (!PROXY) throw new AnalyticsError('not_configured');
  const idToken = await auth.currentUser?.getIdToken().catch(() => null);
  if (!idToken) throw new AnalyticsError('not_signed_in');
  const res = await fetch(`${PROXY}/analytics/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken, range }),
  }).catch(() => null);
  if (!res) throw new AnalyticsError('offline');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AnalyticsError((data as { error?: string }).error || 'failed');
  return data as T;
}

export const fetchAnalyticsReport = (range: AnalyticsRange) => post<AnalyticsReport>(range);
export const fetchRealtimeReport = () => post<RealtimeReport>('realtime');
