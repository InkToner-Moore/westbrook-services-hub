// Website analytics for the manager-only Analytics screen. The worker
// (proxy/src/analytics.js) checks the manager claim on our ID token and reads GA4
// and Search Console server-side; no Google key or token ever reaches the browser.
import { auth } from './firebase';

const PROXY = (import.meta.env.VITE_AI_PROXY_URL as string | undefined)?.replace(/\/$/, '') || '';

export type AnalyticsRange = 'today' | '7d' | '28d';

export interface SearchSummary {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  queries: { query: string; clicks: number; impressions: number; position: number }[];
}

export interface AnalyticsReport {
  range: AnalyticsRange;
  from: string;
  to: string;
  generatedAt: string;
  totals: { users: number; newUsers: number; sessions: number; views: number };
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
  search: SearchSummary | { error: string };
}

// The worker's error codes, as the page words them.
export class AnalyticsError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

export async function fetchAnalyticsReport(range: AnalyticsRange): Promise<AnalyticsReport> {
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
  return data as AnalyticsReport;
}
