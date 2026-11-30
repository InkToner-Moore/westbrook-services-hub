// Number, time and label helpers for the Analytics screen.

export const fmt = (n: number) => Math.round(n).toLocaleString('en-CA');

// 1,284 / 12.9K: compact only where it earns its space (axis ticks, big tiles).
export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return fmt(n);
}

export const pct = (ratio: number, digits = 0) => `${(ratio * 100).toFixed(digits)}%`;

// 72 seconds -> "1m 12s".
export function duration(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}

export type DeltaInfo = { kind: 'up' | 'down' | 'flat' | 'new' | 'none'; percent: number };

export function delta(current: number, previous: number): DeltaInfo {
  if (!previous) return current > 0 ? { kind: 'new', percent: 0 } : { kind: 'none', percent: 0 };
  const percent = ((current - previous) / previous) * 100;
  if (Math.abs(percent) < 0.5) return { kind: 'flat', percent: 0 };
  return { kind: percent > 0 ? 'up' : 'down', percent: Math.abs(percent) };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// "2026-11-29" -> "Sun Nov 29" (or "Nov 29" when short).
export function dayLabel(iso: string, short = false): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y) return iso;
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return short ? `${MONTHS[m - 1]} ${d}` : `${weekday} ${MONTHS[m - 1]} ${d}`;
}

// 0 -> "12 am", 14 -> "2 pm".
export function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${hour < 12 ? 'am' : 'pm'}`;
}

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const HOST_LABELS: Record<string, string> = {
  'inktonermoore.ca': 'Shop site',
  'studio.inktonermoore.ca': 'Studio site',
};

// What each event means, in the shop's words. Events not listed show by name.
const EVENT_LABELS: Record<string, string> = {
  track_package: 'Tracked a parcel',
  refill_check: 'Checked a refill',
  refill_check_found: 'Refill found',
  refill_check_not_found: 'Refill not found',
  refill_check_error: 'Refill check failed',
  call_click: 'Tapped to call',
  email_click: 'Tapped to email',
  directions_click: 'Opened directions',
  contact_click: 'Contact tap (older count)',
  contact_submit: 'Sent a message',
  quote_click: 'Asked for a price',
  example_click: 'Looked at an example',
  shop_site_click: 'Went to the shop site',
  studio_click: 'Went to the studio site',
  staff_login_click: 'Opened staff login',
  hours_view: 'Looked at the hours',
};

const COURIERS: Record<string, string> = { ups: 'UPS', fedex: 'FedEx', purolator: 'Purolator' };
const SERVICES: Record<string, string> = {
  cartridge: 'ink and toner', drop: 'refills', key: 'key cutting', parcel: 'shipping', site: 'websites',
};

// Events GA4 sends on its own; they are not things the shop cares about.
const AUTOMATIC = new Set([
  'page_view', 'session_start', 'first_visit', 'user_engagement', 'scroll', 'click', 'form_start',
  'form_submit', 'file_download', 'view_search_results',
]);

export const isAutomaticEvent = (name: string) => AUTOMATIC.has(name);

export function eventLabel(name: string): string {
  if (EVENT_LABELS[name]) return EVENT_LABELS[name];
  const courier = name.match(/^track_package_(.+)$/);
  if (courier) return `Tracked a parcel: ${COURIERS[courier[1]] || courier[1]}`;
  const service = name.match(/^service_click_(.+)$/);
  if (service) return `Looked at ${SERVICES[service[1]] || service[1]}`;
  return name;
}

// GA4 default channel groups, in the shop's words.
export const CHANNEL_LABELS: Record<string, string> = {
  'Organic Search': 'Search (Google, Bing)',
  Direct: 'Direct (typed, bookmarked, QR)',
  'Organic Social': 'Social media',
  Referral: 'Other websites',
  'Organic Maps': 'Google Maps',
  Email: 'Email',
  Unassigned: 'Unknown',
};

// A page path in plain words.
export const pageLabel = (path: string) => (path === '/' ? 'Home page' : path);

export function trendLabels(granularity: 'hour' | 'day') {
  return {
    axisLabel: (l: string) => (granularity === 'hour' ? hourLabel(Number(l)) : dayLabel(l, true)),
    tipLabel: (l: string, previous?: boolean) => (granularity === 'hour'
      ? `${hourLabel(Number(l))}${previous ? ' yesterday' : ''}`
      : dayLabel(l)),
  };
}
