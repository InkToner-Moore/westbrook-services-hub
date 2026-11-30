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
// Endpoint: POST /analytics/report { idToken, range }
//   range: 'today' | '7d' | '28d' | '90d' | 'realtime'
//
// Response for a normal range (see src/lib/siteAnalytics.ts for the typed copy; every
// field is only ever added to, the older screen still reads totals, hosts, pages,
// channels, actions and search.clicks/impressions/ctr/position/queries):
//   range, from, to, previousFrom, previousTo, generatedAt, timeZone
//   totals {users,newUsers,sessions,views}        current period (older fields)
//   previous {users,newUsers,sessions,views}      the equal-length period before
//   engagement {current, previous}                rates, durations, per-session views
//   trend {granularity:'hour'|'day', labels, previousLabels, current, previous}
//        current/previous each {users[],sessions[],views[]}, aligned by index;
//        a current value is null for a time that has not happened yet
//   hosts, pages, channels, actions               as before
//   newVsReturning, devices, operatingSystems, browsers, geography
//   landingPages, sources, campaigns, heatmap {cells[7][24], max}  (Sunday first)
//   events [{name,count,users,previousCount}]     every event the sites send
//   funnel [{key,label,users}]                    visited, engaged, acted, contacted
//   search {...totals, previous, trend, queries, pages, devices, countries}
//   partial: true when an optional group of GA4 reports failed (those fields are empty)
// GA4 has no exit page dimension, so there is no exit data; the screen says so.
// Realtime: { range:'realtime', generatedAt, total, pages, devices, cities, minutes }.
// Realtime reports cannot filter by host, so they cover the whole GA4 property.

import { PROD_ORIGIN, googleAccessToken, verifiedClaims } from './manager.js';

const HOSTS = ['inktonermoore.ca', 'studio.inktonermoore.ca'];
const RANGES = { today: 0, '7d': 6, '28d': 27, '90d': 89 };
const TIME_ZONE = 'America/Edmonton';
// Events that mean a visitor did something, and the ones that mean they reached us.
// service_click_<kind> is matched by prefix. contact_click is the older name for all
// three contact taps, before they were split.
const ACTION_EVENTS = [
  'track_package', 'refill_check', 'call_click', 'email_click', 'directions_click',
  'contact_click', 'quote_click', 'example_click', 'shop_site_click', 'studio_click',
  'staff_login_click', 'contact_submit',
];
const CONTACT_EVENTS = ['call_click', 'email_click', 'directions_click', 'contact_click', 'quote_click', 'contact_submit'];
const NO_CAMPAIGN = ['(not set)', '(direct)', '(organic)', '(referral)'];
const SCOPES = 'https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly';
const CACHE_SECONDS = 300;
const REALTIME_CACHE_SECONDS = 30;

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
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(d);
}

function calgaryHour() {
  return Number(new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, hour: 'numeric', hourCycle: 'h23' }).format(new Date())) || 0;
}

const num = (v) => Number(v) || 0;
const round = (v, places = 4) => Math.round(num(v) * 10 ** places) / 10 ** places;

// Filter builders for the GA4 Data API.
const inList = (fieldName, values) => ({ filter: { fieldName, inListFilter: { values } } });
const beginsWith = (fieldName, value) => ({ filter: { fieldName, stringFilter: { matchType: 'BEGINS_WITH', value } } });
const hostFilter = inList('hostName', HOSTS);
const withHost = (...extra) => ({ andGroup: { expressions: [hostFilter, ...extra] } });
const desc = (metricName) => [{ metric: { metricName }, desc: true }];

// Rows as { d: [dimension values], m: [numbers], p: period index }. A report with two
// date ranges carries an extra trailing dimension ("date_range_0" / "date_range_1").
function rows(report, multi = false) {
  return (report?.rows || []).map((r) => {
    const d = (r.dimensionValues || []).map((x) => x.value);
    const p = multi ? (d.pop() === 'date_range_1' ? 1 : 0) : 0;
    return { d, m: (r.metricValues || []).map((x) => num(x.value)), p };
  });
}

async function post(url, token, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = new Error(`${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

const gaBase = (property) => `https://analyticsdata.googleapis.com/v1beta/properties/${property}`;

async function batch(token, property, requests) {
  const { reports = [] } = await post(`${gaBase(property)}:batchRunReports`, token, { requests });
  return reports;
}

// The days of a period as YYYY-MM-DD, oldest first, ending `endAgo` days back.
function dayList(length, endAgo) {
  return Array.from({ length }, (_, i) => calgaryDate(endAgo + (length - 1 - i)));
}

function buildTrend(trendRows, days) {
  const length = days + 1;
  const hourly = days === 0;
  const keyOf = (v) => (hourly ? Number(v.slice(8, 10)) : `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`);
  const slots = hourly ? 24 : length;
  const labels = hourly
    ? Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'))
    : dayList(length, 0);
  const previousLabels = hourly
    ? labels.slice()
    : dayList(length, length);
  const blank = () => ({ users: Array(slots).fill(0), sessions: Array(slots).fill(0), views: Array(slots).fill(0) });
  const series = [blank(), blank()];
  const index = [
    new Map(labels.map((l, i) => [hourly ? i : l, i])),
    new Map(previousLabels.map((l, i) => [hourly ? i : l, i])),
  ];
  for (const r of trendRows) {
    const i = index[r.p].get(keyOf(r.d[0]));
    if (i === undefined) continue;
    series[r.p].users[i] = r.m[0];
    series[r.p].sessions[i] = r.m[1];
    series[r.p].views[i] = r.m[2];
  }
  if (hourly) {
    const now = calgaryHour();
    for (const k of Object.keys(series[0])) for (let h = now + 1; h < 24; h += 1) series[0][k][h] = null;
  }
  return {
    granularity: hourly ? 'hour' : 'day',
    labels,
    previousLabels,
    current: series[0],
    previous: series[1],
  };
}

const named = (list, key, valueKey = 'users') => list.map((r) => ({ [key]: r.d[0], [valueKey]: r.m[0] }));

async function gaReport(token, property, days) {
  const current = { startDate: days ? `${days}daysAgo` : 'today', endDate: 'today' };
  const previous = { startDate: `${2 * days + 1}daysAgo`, endDate: `${days + 1}daysAgo` };
  const one = { dateRanges: [current], dimensionFilter: hostFilter };
  const two = { dateRanges: [current, previous], dimensionFilter: hostFilter };
  const trendDimension = days === 0 ? 'dateHour' : 'date';

  // Four parallel batches, none over five requests. Only the first is required: if an
  // optional one fails the screen still works, with those sections empty.
  const required = batch(token, property, [
    {
      ...two,
      metrics: [
        'activeUsers', 'newUsers', 'sessions', 'screenPageViews', 'totalUsers', 'engagementRate',
        'averageSessionDuration', 'userEngagementDuration', 'screenPageViewsPerSession', 'engagedSessions',
      ].map((name) => ({ name })), // GA4 allows 10 metrics per request; bounce rate is 1 - engagementRate

    },
    {
      ...two,
      dimensions: [{ name: trendDimension }],
      metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }],
      limit: 5000,
    },
    { ...one, dimensions: [{ name: 'hostName' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }] },
    {
      ...one,
      dimensions: [{ name: 'hostName' }, { name: 'pagePath' }],
      metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }],
      orderBys: desc('screenPageViews'),
      limit: 10,
    },
    {
      ...one,
      dimensions: [{ name: 'sessionDefaultChannelGroup' }],
      metrics: [{ name: 'sessions' }],
      orderBys: desc('sessions'),
    },
  ]);
  const audience = batch(token, property, [
    {
      ...two,
      dimensions: [{ name: 'eventName' }],
      metrics: [{ name: 'eventCount' }, { name: 'totalUsers' }],
      orderBys: desc('eventCount'),
      limit: 100,
    },
    { ...one, dimensions: [{ name: 'newVsReturning' }], metrics: [{ name: 'activeUsers' }, { name: 'sessions' }] },
    {
      ...one,
      dimensions: [{ name: 'deviceCategory' }],
      metrics: [{ name: 'activeUsers' }, { name: 'sessions' }],
      orderBys: desc('activeUsers'),
    },
    {
      ...one,
      dimensions: [{ name: 'operatingSystem' }],
      metrics: [{ name: 'activeUsers' }],
      orderBys: desc('activeUsers'),
      limit: 5,
    },
    {
      ...one,
      dimensions: [{ name: 'browser' }],
      metrics: [{ name: 'activeUsers' }],
      orderBys: desc('activeUsers'),
      limit: 5,
    },
  ]);
  const behaviour = batch(token, property, [
    {
      ...one,
      dimensions: [{ name: 'city' }, { name: 'region' }, { name: 'country' }],
      metrics: [{ name: 'activeUsers' }, { name: 'sessions' }],
      orderBys: desc('activeUsers'),
      limit: 25,
    },
    {
      ...one,
      dimensions: [{ name: 'hostName' }, { name: 'landingPage' }],
      metrics: [{ name: 'sessions' }, { name: 'engagementRate' }],
      orderBys: desc('sessions'),
      limit: 10,
    },
    {
      ...one,
      dimensions: [{ name: 'sessionSource' }, { name: 'sessionMedium' }],
      metrics: [{ name: 'sessions' }],
      orderBys: desc('sessions'),
      limit: 10,
    },
    {
      ...one,
      dimensions: [{ name: 'sessionCampaignName' }],
      metrics: [{ name: 'sessions' }],
      dimensionFilter: withHost({ notExpression: inList('sessionCampaignName', NO_CAMPAIGN) }),
      orderBys: desc('sessions'),
      limit: 10,
    },
    {
      ...one,
      dimensions: [{ name: 'dayOfWeek' }, { name: 'hour' }],
      metrics: [{ name: 'sessions' }],
      limit: 200,
    },
  ]);
  const funnel = batch(token, property, [
    {
      ...one,
      metrics: [{ name: 'totalUsers' }],
      dimensionFilter: withHost({ orGroup: { expressions: [inList('eventName', ACTION_EVENTS), beginsWith('eventName', 'service_click_')] } }),
    },
    { ...one, metrics: [{ name: 'totalUsers' }], dimensionFilter: withHost(inList('eventName', CONTACT_EVENTS)) },
  ]);

  const [core, ...optional] = await Promise.allSettled([required, audience, behaviour, funnel]);
  if (core.status === 'rejected') throw core.reason;
  const [totalsR, trendR, hostsR, pagesR, channelsR] = core.value;
  const [audienceR, behaviourR, funnelR] = optional.map((o) => (o.status === 'fulfilled' ? o.value : []));
  const partial = optional.some((o) => o.status === 'rejected');

  const totalRows = rows(totalsR, true);
  const metricsOf = (p) => totalRows.find((r) => r.p === p)?.m || Array(10).fill(0);
  const summary = (m) => ({
    users: m[0], newUsers: m[1], sessions: m[2], views: m[3], visitors: m[4],
    engagementRate: round(m[5]),
    avgSessionSeconds: round(m[6], 1),
    engagementSecondsPerUser: m[0] ? round(m[7] / m[0], 1) : 0,
    viewsPerSession: round(m[8], 2),
    bounceRate: m[2] ? round(1 - m[5]) : 0,
    engagedSessions: m[9],
  });
  const eng = ({ users, newUsers, sessions, views, ...rest }) => rest;
  const cur = summary(metricsOf(0));
  const prev = summary(metricsOf(1));

  const events = rows(audienceR[0], true);
  const eventMap = new Map();
  for (const r of events) {
    const e = eventMap.get(r.d[0]) || { name: r.d[0], count: 0, users: 0, previousCount: 0 };
    if (r.p === 0) {
      e.count = r.m[0];
      e.users = r.m[1];
    } else {
      e.previousCount = r.m[0];
    }
    eventMap.set(r.d[0], e);
  }
  const ev = Object.fromEntries([...eventMap.values()].map((e) => [e.name, e.count]));
  const calls = ev.call_click || 0;
  const emails = ev.email_click || 0;
  const directions = ev.directions_click || 0;

  const hosts = rows(hostsR);
  const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const r of rows(behaviourR[4])) {
    const day = Number(r.d[0]);
    const hour = Number(r.d[1]);
    if (day >= 0 && day < 7 && hour >= 0 && hour < 24) heat[day][hour] = r.m[0];
  }
  const funnelUsers = (report) => rows(report)[0]?.m[0] || 0;
  const visited = cur.visitors;
  const engaged = Math.min(cur.users, visited);
  const acted = Math.min(funnelUsers(funnelR[0]), engaged || visited);
  const contacted = Math.min(funnelUsers(funnelR[1]), acted);

  return {
    previousFrom: calgaryDate(2 * days + 1),
    previousTo: calgaryDate(days + 1),
    timeZone: TIME_ZONE,
    totals: { users: cur.users, newUsers: cur.newUsers, sessions: cur.sessions, views: cur.views },
    previous: { users: prev.users, newUsers: prev.newUsers, sessions: prev.sessions, views: prev.views },
    engagement: {
      current: eng(cur),
      previous: eng(prev),
    },
    trend: buildTrend(rows(trendR, true), days),
    hosts: HOSTS.map((host) => {
      const r = hosts.find((x) => x.d[0] === host);
      return { host, users: r?.m[0] || 0, views: r?.m[1] || 0 };
    }),
    pages: rows(pagesR).map((r) => ({ host: r.d[0], path: r.d[1], views: r.m[0], users: r.m[1] })),
    channels: rows(channelsR).map((r) => ({ channel: r.d[0], sessions: r.m[0] })),
    actions: {
      calls,
      emails,
      directions,
      contactTotal: calls + emails + directions + (ev.contact_click || 0),
      parcelLookups: ev.track_package || 0,
      refillChecks: ev.refill_check || 0,
    },
    events: [...eventMap.values()],
    newVsReturning: rows(audienceR[1]).map((r) => ({ type: r.d[0], users: r.m[0], sessions: r.m[1] })),
    devices: rows(audienceR[2]).map((r) => ({ device: r.d[0], users: r.m[0], sessions: r.m[1] })),
    operatingSystems: named(rows(audienceR[3]), 'name'),
    browsers: named(rows(audienceR[4]), 'name'),
    geography: rows(behaviourR[0]).map((r) => ({ city: r.d[0], region: r.d[1], country: r.d[2], users: r.m[0], sessions: r.m[1] })),
    landingPages: rows(behaviourR[1]).map((r) => ({ host: r.d[0], path: r.d[1], sessions: r.m[0], engagementRate: round(r.m[1]) })),
    sources: rows(behaviourR[2]).map((r) => ({ source: r.d[0], medium: r.d[1], sessions: r.m[0] })),
    campaigns: rows(behaviourR[3]).map((r) => ({ campaign: r.d[0], sessions: r.m[0] })),
    heatmap: { cells: heat, max: Math.max(0, ...heat.flat()) },
    funnel: [
      { key: 'visited', label: 'Visited a site', users: visited },
      { key: 'engaged', label: 'Stayed and looked around', users: engaged },
      { key: 'acted', label: 'Tapped or checked something', users: acted },
      { key: 'contacted', label: 'Reached out to the shop', users: contacted },
    ],
    partial,
  };
}

// Live visitors. GA4 realtime has no host dimension, so this is the whole property.
async function realtimeReport(token, property) {
  const run = (dimensions, metricName = 'activeUsers', extra = {}) =>
    post(`${gaBase(property)}:runRealtimeReport`, token, {
      dimensions: dimensions.map((name) => ({ name })),
      metrics: [{ name: metricName }],
      ...extra,
    });
  const top = (dimension) => run([dimension], 'activeUsers', { orderBys: desc('activeUsers'), limit: 8 });
  const [total, screens, devices, cities, minutes] = await Promise.all([
    run([]), top('unifiedScreenName'), top('deviceCategory'), top('city'), run(['minutesAgo'], 'activeUsers', { limit: 30 }),
  ]);
  const byMinute = Array(30).fill(0);
  for (const r of rows(minutes)) {
    const i = Number(r.d[0]);
    if (i >= 0 && i < 30) byMinute[i] = r.m[0];
  }
  return {
    range: 'realtime',
    generatedAt: new Date().toISOString(),
    total: rows(total)[0]?.m[0] || 0,
    pages: named(rows(screens), 'name'),
    devices: named(rows(devices), 'device'),
    cities: named(rows(cities), 'city').filter((c) => c.city !== '(not set)'),
    // Index 0 is this minute, 29 is thirty minutes ago.
    minutes: byMinute,
  };
}

async function searchReport(token, site, days) {
  const url = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`;
  const length = days + 1;
  const period = { startDate: calgaryDate(days), endDate: calgaryDate(0) };
  const before = { startDate: calgaryDate(2 * days + 1), endDate: calgaryDate(days + 1) };
  const call = (extra, range = period) => post(url, token, { ...range, dataState: 'all', ...extra }).catch((e) => {
    e.message = `gsc ${e.status}`;
    throw e;
  });
  const totalsOf = (report) => {
    const t = report.rows?.[0] || {};
    return { clicks: num(t.clicks), impressions: num(t.impressions), ctr: round(t.ctr), position: round(t.position, 2) };
  };
  const list = (report, key) => (report.status === 'fulfilled' ? report.value.rows || [] : []).map((r) => ({
    [key]: r.keys?.[0] || '',
    clicks: num(r.clicks),
    impressions: num(r.impressions),
    ctr: round(r.ctr),
    position: round(r.position, 2),
  }));
  const [totals, prevTotals, daily, queries, pages, devices, countries] = await Promise.allSettled([
    call({}),
    call({}, before),
    call({ dimensions: ['date'], rowLimit: 200 }, { startDate: before.startDate, endDate: period.endDate }),
    call({ dimensions: ['query'], rowLimit: 25 }),
    call({ dimensions: ['page'], rowLimit: 10 }),
    call({ dimensions: ['device'], rowLimit: 5 }),
    call({ dimensions: ['country'], rowLimit: 5 }),
  ]);
  if (totals.status === 'rejected') throw totals.reason;

  const labels = dayList(length, 0);
  const previousLabels = dayList(length, length);
  const byDate = new Map((daily.status === 'fulfilled' ? daily.value.rows || [] : []).map((r) => [r.keys?.[0], r]));
  const pick = (dates, field) => dates.map((d) => num(byDate.get(d)?.[field]));
  return {
    ...totalsOf(totals.value),
    previous: prevTotals.status === 'fulfilled' ? totalsOf(prevTotals.value) : null,
    trend: {
      labels,
      previousLabels,
      clicks: pick(labels, 'clicks'),
      impressions: pick(labels, 'impressions'),
      previousClicks: pick(previousLabels, 'clicks'),
      previousImpressions: pick(previousLabels, 'impressions'),
    },
    queries: list(queries, 'query'),
    pages: list(pages, 'page'),
    devices: list(devices, 'device'),
    countries: list(countries, 'country'),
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

  const realtime = payload?.range === 'realtime';
  const range = Object.hasOwn(RANGES, payload?.range) ? payload.range : '7d';
  const property = String(env.GA4_PROPERTY_ID || '').trim();
  const dataSa = parseSa(env.GA_SA || env.FIREBASE_SA_PROD);
  if (!/^\d+$/.test(property) || !dataSa) return { status: 503, body: { error: 'not_connected' } };

  // The same numbers for every manager: cache a few minutes to spare the quota
  // (thirty seconds for the live card). "v2" keeps the older response shape out.
  const cache = globalThis.caches?.default;
  const cacheName = realtime ? 'realtime' : range;
  const key = new Request(`https://analytics-cache.invalid/${property}/v2/${cacheName}`);
  const hit = cache && (await cache.match(key));
  if (hit) return { status: 200, body: await hit.json() };
  const cacheSeconds = realtime ? REALTIME_CACHE_SECONDS : CACHE_SECONDS;
  const store = async (body) => {
    if (cache) {
      await cache.put(key, new Response(JSON.stringify(body), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${cacheSeconds}` },
      }));
    }
  };

  if (realtime) {
    const token = await googleAccessToken(dataSa, SCOPES);
    try {
      const body = await realtimeReport(token, property);
      await store(body);
      return { status: 200, body };
    } catch (e) {
      const body = failure(e);
      return { status: body.error === 'no_access' ? 503 : 502, body };
    }
  }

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
  await store(body);
  return { status: 200, body };
}
