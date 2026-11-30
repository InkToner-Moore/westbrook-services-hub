// Google Analytics 4 for the customer page. One property covers inktonermoore.ca and
// studio.inktonermoore.ca (studio/main.js loads the same ID); reports split them by
// hostname. Linked to Search Console, so search queries show up next to visits.
//
// It only sends from the live domain: staging, previews, localhost and the staff
// apps (which never call initAnalytics) send nothing. Events never carry a name,
// tracking number or anything else a customer typed.

export const GA_MEASUREMENT_ID = "G-95X7G1SMZ2";
const LIVE_HOST = "inktonermoore.ca";
const STUDIO_ORIGIN = "https://studio.inktonermoore.ca";
const CONTACT_EVENTS = { phone: "call_click", email: "email_click", map: "directions_click" } as const;

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

let enabled = false;

export function initAnalytics(): void {
  if (enabled || !GA_MEASUREMENT_ID || window.location.hostname !== LIVE_HOST) return;
  enabled = true;

  window.dataLayer = window.dataLayer || [];
  // gtag.js reads the real `arguments` object, so this cannot be an arrow function.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_MEASUREMENT_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  // Calls, emails and map taps, wherever the link sits on the page.
  document.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link) return;
    const href = link.getAttribute("href") || "";
    const method = href.startsWith("tel:") ? "phone"
      : href.startsWith("mailto:") ? "email"
      : /google\.[a-z.]+\/maps|maps\.app\.goo\.gl/.test(href) ? "map"
      : null;
    // One event per kind, so GA4 counts each without a custom dimension.
    if (method) {
      trackEvent(CONTACT_EVENTS[method], { method });
      return;
    }
    // Other taps worth counting: a service chip or row, the studio, the staff login.
    // The kind is part of the event name; GA4 cannot split by parameter without a
    // custom dimension.
    const service = href.match(/^#service-([a-z]+)$/);
    if (service) trackEvent(`service_click_${service[1]}`);
    else if (href.startsWith(STUDIO_ORIGIN)) trackEvent("studio_click");
    else if (href === "/staff" || href.startsWith("/staff/")) trackEvent("staff_login_click");
  });
}

export function trackEvent(name: string, params: Record<string, string | number> = {}): void {
  if (enabled) window.gtag?.("event", name, params);
}
