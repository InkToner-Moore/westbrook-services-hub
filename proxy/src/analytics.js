// Website analytics for the staff app's manager-only Analytics screen.
//
// The staff app never talks to Google itself: no key or token for GA4 or Search
// Console reaches the browser. It posts its Firebase ID token here; the token must
// be valid for the caller's project and carry the `manager: true` claim (the one
// the manager PIN unlock mints, see manager.js). Then this worker reads GA4 and
// Search Console with a service account and returns plain numbers.
//
// Config:
//   GA4_PROPERTY_ID (var)     the numeric GA4 property ID (not the G- tag ID)
//   GSC_SITE        (var)     Search Console property, default sc-domain:inktonermoore.ca
//   GA_SA           (secret)  service account JSON with Viewer on the GA4 property
//                             and access to Search Console; FIREBASE_SA_PROD if unset
//
// Endpoint: POST /analytics/report { idToken, range: 'today' | '7d' | '28d' }

import { PROD_ORIGIN, googleAccessToken, verifiedClaims } from './manager.js';

const HOSTS = ['inktonermoore.ca', 'studio.inktonermoore.ca'];
const RANGES = { today: 0, '7d': 6, '28d': 27 };
// Site events (src/lib/analytics.ts, studio/main.js). contact_click is the older
// name for all three contact taps, before they were split.
const EVENTS = [
  'call_click', 'email_click', 'directions_click', 'contact_click', 'track_package', 'refill_check',
];
const SCOPES = 'https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly';
const CACHE_SECONDS = 300;

function parseSa(json) {
  try {
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

// YYYY-MM-DD in Calgary, `daysAgo` days back.
function calgaryDate(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton' }).format(d);
}

const hostFilter = { filter: { fieldName: 'hostName', inListFilter: { values: HOSTS } } };
const num = (v) => Number(v) || 0;

function rows(report) {
  return (report?.rows || []).map((r) => ({
    d: (r.dimensionValues || []).map((x) => x.value),
    m: (r.metricValues || []).map((x) => num(x.value)),
  }));
}

async function gaReport(token, property, days) {
  const dateRanges = [{ startDate: days ? `${days}daysAgo` : 'today', endDate: 'today' }];
  const base = { dateRanges, dimensionFilter: hostFilter };
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:batchRunReports`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requests: [
        { ...base, metrics: [{ name: 'activeUsers' }, { name: 'newUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }] },
        { ...base, dimensions: [{ name: 'hostName' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }] },
        {
          ...base,
          dimensions: [{ name: 'hostName' }, { name: 'pagePath' }],
          metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }],
          orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
          limit: 10,
        },
        {
          ...base,
          dimensions: [{ name: 'sessionDefaultChannelGroup' }],
          metrics: [{ name: 'sessions' }],
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        },
        {
          dateRanges,
          dimensions: [{ name: 'eventName' }],
          metrics: [{ name: 'eventCount' }],
          dimensionFilter: {
            andGroup: {
              expressions: [hostFilter, { filter: { fieldName: 'eventName', inListFilter: { values: EVENTS } } }],
            },
          },
        },
      ],
    }),
  });
  if (!res.ok) {
    const err = new Error(`ga ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const { reports = [] } = await res.json();
  const [totals, hosts, pages, channels, events] = reports.map(rows);
  const t = totals[0]?.m || [0, 0, 0, 0];
  const ev = Object.fromEntries(events.map((r) => [r.d[0], r.m[0]]));
  const calls = ev.call_click || 0;
  const emails = ev.email_click || 0;
  const directions = ev.directions_click || 0;
  return {
    totals: { users: t[0], newUsers: t[1], sessions: t[2], views: t[3] },
    hosts: HOSTS.map((host) => {
      const r = hosts.find((x) => x.d[0] === host);
      return { host, users: r?.m[0] || 0, views: r?.m[1] || 0 };
    }),
    pages: pages.map((r) => ({ host: r.d[0], path: r.d[1], views: r.m[0], users: r.m[1] })),
    channels: channels.map((r) => ({ channel: r.d[0], sessions: r.m[0] })),
    actions: {
      calls,
      emails,
      directions,
      contactTotal: calls + emails + directions + (ev.contact_click || 0),
      parcelLookups: ev.track_package || 0,
      refillChecks: ev.refill_check || 0,
    },
  };
}

async function searchReport(token, site, days) {
  const url = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`;
  const body = { startDate: calgaryDate(days), endDate: calgaryDate(0), dataState: 'all' };
  const call = (extra) => fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, ...extra }),
  }).then(async (res) => {
    if (!res.ok) {
      const err = new Error(`gsc ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  });
  const [totals, queries] = await Promise.all([call({}), call({ dimensions: ['query'], rowLimit: 8 })]);
  const t = totals.rows?.[0] || {};
  return {
    clicks: num(t.clicks),
    impressions: num(t.impressions),
    ctr: num(t.ctr),
    position: num(t.position),
    queries: (queries.rows || []).map((r) => ({
      query: r.keys?.[0] || '',
      clicks: num(r.clicks),
      impressions: num(r.impressions),
      position: num(r.position),
    })),
  };
}

const failure = (e) => ({ error: e?.status === 403 || e?.status === 401 ? 'no_access' : 'failed' });

// Returns { status, body }. worker.js applies CORS and serialises.
export async function handleAnalytics(pathname, payload, env, origin) {
  if (pathname !== '/analytics/report') return { status: 404, body: { error: 'not_found' } };

  // Who is asking: a manager session of the caller's own Firebase project.
  const authSa = parseSa(origin === PROD_ORIGIN ? env.FIREBASE_SA_PROD : env.FIREBASE_SA);
  if (!authSa) return { status: 500, body: { error: 'not_configured' } };
  const claims = await verifiedClaims(payload?.idToken, authSa.project_id);
  if (!claims) return { status: 401, body: { error: 'not_signed_in' } };
  if (claims.manager !== true) return { status: 403, body: { error: 'manager_only' } };

  const range = Object.hasOwn(RANGES, payload?.range) ? payload.range : '7d';
  const property = String(env.GA4_PROPERTY_ID || '').trim();
  const dataSa = parseSa(env.GA_SA || env.FIREBASE_SA_PROD);
  if (!/^\d+$/.test(property) || !dataSa) return { status: 503, body: { error: 'not_connected' } };

  // The same numbers for every manager: cache a few minutes to spare the quota.
  const cache = globalThis.caches?.default;
  const key = new Request(`https://analytics-cache.invalid/${property}/${range}`);
  const hit = cache && (await cache.match(key));
  if (hit) return { status: 200, body: await hit.json() };

  const days = RANGES[range];
  const token = await googleAccessToken(dataSa, SCOPES);
  const site = env.GSC_SITE || 'sc-domain:inktonermoore.ca';
  const [ga, search] = await Promise.allSettled([
    gaReport(token, property, days),
    searchReport(token, site, days),
  ]);
  if (ga.status === 'rejected') {
    const body = failure(ga.reason);
    return { status: body.error === 'no_access' ? 503 : 502, body };
  }
  const body = {
    range,
    from: calgaryDate(days),
    to: calgaryDate(0),
    generatedAt: new Date().toISOString(),
    ...ga.value,
    search: search.status === 'fulfilled' ? search.value : failure(search.reason),
  };
  if (cache) {
    await cache.put(key, new Response(JSON.stringify(body), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${CACHE_SECONDS}` },
    }));
  }
  return { status: 200, body };
}
