# UI Rehaul - Handoff (living state)

Read `DESIGN-SPEC.md` and `PLAN.md` first. This records where the rehaul stands.

## Which project this is (written 2026-10-07)

**This repo is V2 of the Ink Toner & Moore app, and it is where the app work happens.**
When Parsa says "ITM", "the v2", "the staff dashboard" or names any tool the shop uses,
he means this. V1 and V2 are one app, each with the customer side and the staff side
together; there is no separate customer repo and staff repo.

- **V1**: this GitHub repo's `main`, live at inktonermoore.ca. The checkout at
  `../westbrook-services-hub-v1` is for looking only.
- **V2**: this checkout (registered as WESTBROOK). Staging is `ink-toner-moore.pages.dev`.
- **Not the app**: `/home/user/Programming/trout-sites/inktonermoore`, registered as
  TROUT-ITM (named ITM-SITE until 2026-10-07). It is a separate site for the shop built
  on the Laketrout platform, customer pages only, never live. Nothing from here belongs
  there and nothing from there belongs here.

**The last two sessions, both opened in TROUT-ITM by mistake on 2026-10-07:**

1. The first did its work here: everything under the next START HERE. It is committed on
   `timesheet-shifts-ux` and on staging (`origin/dev` matched that branch when checked
   later the same day).
2. The second changed nothing in this repo. It fixed the test suites in TROUT-ITM and in
   the Laketrout template, then checked this repo: tree clean, no stray code in either
   direction. It tried the proxy deploy listed under "Waiting on Parsa" below and could
   not: the Cloudflare login on this machine is still expired.

## Update (written 2026-11-29, SEO, Google 403, GA4 and staff Analytics session)

**inktonermoore.ca is indexed by Google** (Search Console confirmed 2026-11-29). Before
this, a search for the shop's name only showed studio.inktonermoore.ca.

- **The real cause was a 403 to Googlebot.** Cloudflare's managed rule "Block AI
  training crawlers" (ruleset "Cloudflare Bot Management rules for all plans") blocked
  real Googlebot (AS15169) on `/`. Parsa turned it off on 2026-11-29; the next crawl
  indexed the page. A spoofed Googlebot user agent from elsewhere always got 200, so
  only Search Console's live test or Cloudflare Security Events show this kind of block.
  Studio is in the same zone and was covered by the same rule.
- **SEO fixes shipped** (PRs #14, #15): canonical, a real title, `Store` JSON-LD and a
  crawlable fallback in `public.html`; `public/sitemap.xml` and a robots.txt naming it
  (`/staff` and `/v2/` disallowed) on `main`; studio got a canonical and Organization
  JSON-LD with the shop as parent. The street address in the JSON-LD (1200 37 St SW) is
  from memory; Parsa to confirm it against the Business Profile.
- **GA4** `G-95X7G1SMZ2` on the customer page (`src/lib/analytics.ts`) and studio
  (`studio/main.js`), live-hostname only, Google signals off. Linked to Search Console.
  Events: `track_package`, `refill_check`, `call_click`, `email_click`,
  `directions_click` (`contact_click` is the older combined name). PRs #16, #17, #19.
- **Staff Analytics** (V2 `/staff/analytics`, manager only, PRs #18, #19): the worker's
  `POST /analytics/report` checks the Firebase ID token for `manager: true`, then reads
  GA4 and Search Console with `FIREBASE_SA_PROD` (or `GA_SA`). No Google credential in
  the browser. `GA4_PROPERTY_ID` in `proxy/wrangler.toml` is still empty: fill it with
  the numeric property ID (Admin API `accountSummaries` once the APIs answer) and
  redeploy the worker. The service account
  `firebase-adminsdk-fbsvc@inktonermoore.iam.gserviceaccount.com` is a GA4 Viewer and a
  Search Console user; Parsa enabled the Analytics Data, Search Console and Analytics
  Admin APIs on project `inktonermoore` on 2026-11-29 (they were still propagating
  when this was written).
- **In flight:** a richer Analytics screen (trends, realtime, audience, map, funnel,
  Search tab) on branch `staff-analytics-v2`, not merged yet.
- **Open with Parsa:** whether to add robots.txt rules asking AI training crawlers
  (GPTBot, ClaudeBot, CCBot, Google-Extended and similar) to stay out, instead of the
  Cloudflare rule that caught Googlebot.

## Update (written 2026-11-10, receipts customer and terms session)

Branch `receipt-customer-terms` (off `receipt-terms-no-scan`); `origin/dev` = its tip.
**Prod `main`**: PR #13 merged, `STAFF_V2_REF` = `4e1468c`; deploy green on both hosts,
and the live `/v2` bundle holds "Add terms to this receipt". `PUBLIC_REF` unchanged.

- Fixed: the Receipts page tabs (Shipping, Keys, Cartridge, Toner) never passed the
  customer to the open receipt, so finished receipts had no name or phone; the shipping
  line dropped the tracking number. `mergeCartCustomer` in `ai/context.tsx` (first one
  named wins, persisted in sessionStorage `ai-open-receipt-customer`).
- Terms: a receipt with a shipping line always prints `SHIPPING_FOOTNOTE` (box locked
  on, text not editable). Other receipts print terms only when "Add terms to this
  receipt" is ticked on the open receipt (`CartPanel.tsx`), with the text editable for
  that receipt (`finalizeCart(customer, { footnote })`, `buildCartReceiptOpts`).
- V1 needed nothing: it prints the terms only in `generateShippingPDF`, and no other V1
  receipt can hold shipping lines. Parsa asked that V1 not change.
- Checked: tsc, eslint, both builds, `run.mjs` 46/46, `sweep.mjs` same 1 calendar-drift
  miss; a browser run on the dev server with three PDFs read. Not checked: a printed
  receipt on staging or prod.
- Seen, not fixed: two receipts made in the same minute share a receipt number
  (`generateReceiptNumber` is date and minute based).
- MXroute webmail (`mail.inktonermoore.ca`) branding: Parsa set it; the manifest now has
  "ITM Mail" and icons. Not this repo.

## START HERE (written 2026-11-04, exit of the receipts, email and manager PIN session)

**Next session is for:** whatever Parsa brings after trying the manager PIN on prod
`/v2/staff`. If he brings nothing, the carried items below: GitHub Pages removal
first (it now actively breaks releases, see Constraints). Not a numbered `PLAN.md`
step (`PLAN.md` has no completion markers). Building, not planning.

**Where things stand (observed 2026-11-04, at exit):**
- Branch `receipt-terms-no-scan` (off `staff-v2-rollout`), tip is this handoff commit;
  the last code commit is `1445873`. Tree clean, level with its remote, `origin/dev` =
  the branch tip, so staging has all of it.
- **Prod `main` is at `893c0fa`** (PRs #9, #10, #11, #12 merged this session, Parsa's
  go-ahead each time). `PUBLIC_REF` = `d08f1a3`, `STAFF_V2_REF` = `1445873`. Live on
  Cloudflare `itm-site`, checked in the served bundles. GitHub Pages (the rollback
  host) last got `893c0fa` too (that run was green on every step).
- Open PRs: #8 `sec/jspdf-dompurify` (Oct 23, jspdf 4 and friends, not looked at in
  a browser, merging deploys prod: Parsa's call) and #1 `docs-align-claude-md` (Sept 1).
- Gate at exit: `tsc -p tsconfig.app.json --noEmit` exit 0; eslint on every `src` and
  `proxy` file changed this session clean; `yarn build` and `yarn build:public` built;
  `run.mjs` 46 of 46; `sweep.mjs` 599 of 606, **1 missed**, 6 known gaps; dash scan
  clean. The miss is `"add shift for sue 10-6 oct 8, 9  >>  plus the 23rd"`, and it
  misses the same way at `da8b884` (before this session), so it is calendar drift (oct
  8 is now in the past), not a regression. Rewrite that case with a date worked out
  from today, as `COMING_MON_FRI` in `corpus.mjs` does.

**Built this session, do NOT rebuild:**
- Customer page: "scanning" is gone from the "Also at the counter" line in
  `Services.tsx` (the shop does not scan). Live.
- Shipping terms on receipts. `SHIPPING_FOOTNOTE` in `lib/simpleReceipt.ts` (final
  charge, no refund on shipping or service, check every detail before leaving the
  counter, not responsible once with the carrier). Printed on the AI shipping receipt
  and on the combined cart receipt whenever a line has `source === 'shipping'`
  (`ai/cart.ts`). V1 has the same words hand-drawn in `generateShippingPDF` in its
  `StaffReceipts.tsx` on `main`, plus page breaks (`ensureRoom`): before this, a V1
  shipping receipt with three or more packages drew its totals off the page. V1 PDFs
  were rendered and looked at with 1, 3 and 6 packages; the V2 footnote was not printed.
- The default shop email is `inktonerandmoore@gmail.com` (`DEFAULT_SHOP_SETTINGS` in
  `lib/shopSettings.ts`), "for now", because `contact@inktonermoore.ca` has no
  confirmed mailbox. Prod has no `settings/shop` doc, so the default is what shows.
  Parsa said "inktonermoore.com"; the site is `.ca`, read as a slip.
- **Manager PIN on prod.** A right PIN looped on prod because the worker held only
  the DEV service account and minted DEV custom tokens. Now (`proxy/src/manager.js`):
  the worker picks `FIREBASE_SA_PROD` for origin `https://inktonermoore.ca`, else
  `FIREBASE_SA`; signing keys are cached per account; set-pin, unlock and lock
  require the caller's Firebase ID token, verified against Google's securetoken JWKS
  for that project, and mint only for its `sub`. Before this, any uid in the body got
  a token with no check (a hole on DEV, and it would have been on prod). The client
  (`lib/managerAuth.ts`) sends `idToken`, and a failed custom-token sign-in or token
  refresh returns an error instead of hanging. Worker deployed; secret
  `FIREBASE_SA_PROD` set from keyvault `westbrook_firebase_prod`. Prod
  `accessPins/manager` copied create-only from DEV (same pepper, so same PIN). Codex
  reviewed the worker change (one finding, fixed). Probed from both origins: status
  reads the right project, unlock and lock without a token get 401.
  `docs/ENVIRONMENTS.md` and `docs/ai-mode/proxy.md` describe it.

**Not checked:** a real manager unlock on prod or staging (no agent login; Parsa was
asked to try it); a printed V2 receipt with the footnote; `settings/shop` writes on
prod (prod has no rule for it, so a manager save there is still refused).

**Not done, carry into the next session:**
1. **GitHub Pages removal**, overdue (due about 2026-10-26), with Parsa's OK: a PR to
   `main` dropping the Pages steps and `public/CNAME`, then Pages off in the repo
   settings, then one line to the GrandITM platform session that it is gone. Offered
   to Parsa on 2026-11-04, no answer yet.
2. The sweep case above (calendar drift).
3. PR #8 (security bumps): needs a receipt PDF tried on staging before Parsa merges.
4. No rate limiting on `/manager/unlock` (noted in `docs/ai-mode/proxy.md`). Now that
   it guards prod, throttling is worth adding.
5. Everything under "Waiting on Parsa" and "Not done" in the 2026-10-21 sections below
   still stands, except the prod proxy worker (done here).

**Constraints this session found (the older lists below still stand):**
- **The deploy runs the GitHub Pages step before the Cloudflare step.** When
  `actions/deploy-pages` times out (it did on 2026-11-04), Cloudflare is skipped and
  prod does not change, though the PR is merged. Re-running the failed job then fails
  on a duplicate `github-pages` artifact, and the workflow has no
  `workflow_dispatch`. Recovery: merge an empty commit to `main` through a PR (#12 is
  the model). After every release, check `itm-site`'s newest deployment through the
  Cloudflare API (`/accounts/<id>/pages/projects/itm-site/deployments`), not just the
  run's exit.
- Check a live release with a string unique to the change. `idToken:` matched
  Firebase SDK code in the old bundle and gave a false "it is live".
- `wrangler pages deployment list --json` printed nothing parseable here; use the
  Cloudflare API with the keyvault token instead.
- The staging Pages project emails Parsa a failure for every branch cut from `main`
  (the release branches). Harmless, as noted before, but he notices them; tell him.
- `keyvault run a b -- ...` with two keys of different env var names works (used for
  `FIREBASE_SA_DEV` plus `FIREBASE_SA_PROD`, and the Cloudflare token plus the prod
  account). Feed an account to a script that wants a file with
  `<(printenv FIREBASE_SA_PROD)`, never a file on disk.
- Moving `PUBLIC_REF` or `STAFF_V2_REF`: before the PR, list what changes between the
  old and new pin in what ships (for the customer page, the esbuild metafile of
  `src/public-main.tsx` intersected with `git diff --name-only`). Parsa asked "will
  anything else change?"; answer that with evidence.
- V1 edits go in a throwaway worktree off `origin/main` (outside the repo, e.g.
  `/tmp`), removed afterwards; it gets a copy of `.env`.

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- Does the manager PIN work on prod `/v2/staff` now? Lands in `proxy/src/manager.js`
  or `lib/managerAuth.ts` if not.
- GitHub Pages removal now (item 1)?
- When the `inktonermoore.ca` mailbox works, switch the email back
  (`lib/shopSettings.ts`, then move `PUBLIC_REF` and `STAFF_V2_REF`).
- PR #8.
- Still open from the sections below: V2 as the default, Moneris, the prod
  `settings/shop` rule, the key board suspects, slip quantities, and the rest.

**Working rules:** as in the 2026-10-21 and 2026-10-18 sections below. Before every
commit: `tsc`, eslint on the changed files, `yarn build`, `yarn build:public` when the
customer page's imports changed, the dash scan, and both parser scripts (one at a
time) for `src/ai` or `lib/keyReference.ts`. One commit per change he asks for; push
the branch and fast-forward `dev`. A release is a PR to `main` moving a pin (plus V1
edits when asked), merged by the agent once Parsa has said to deploy. The worker is
deployed by hand (`cd proxy && keyvault run westbrook_cloudflare_dev -- npx
--no-install wrangler deploy`, `CLOUDFLARE_ACCOUNT_ID` set); it serves staging and
prod at once, so a worker change is live on prod the moment it deploys.

**Still placeholder, must not reach a customer:** `purchase` with no executor
(Moneris not wired), the install manifest and device lock untried on a real device.
The public email is now the Gmail, which works.

## Earlier (written 2026-10-21, exit of the V2 staff rollout session)

**Next session is for:** whatever Parsa brings after he adds the prod Firestore rules
and tries `/v2/staff` on prod. Then turn on V1's "Try the new version" button
(`VITE_OFFER_V2: "true"` in `main`'s `deploy.yml`, a PR to `main`). He gave this
session full rein on PRs and merges ("take care of PRs and merges yourself").

**Where things stand (observed at exit):**
- Branch `staff-v2-rollout` (off `public-prod`), pushed; `origin/dev` = it, so
  staging has everything. Tree clean apart from this handoff.
- **Prod `main`**: PR #5 then PR #6 merged, both deploys green on both hosts.
  `PUBLIC_REF` unchanged (`962854d`). New pin `STAFF_V2_REF` = `5a9f66f`.
- Live, checked in a real browser: `/` customer page; `/staff` V1 login as before
  for a device with no choice; `/v2/staff` the V2 login with "Use the old version";
  the switch both ways; a device set to V2 is sent from `/staff` to `/v2/staff`;
  `/staff/requests` stays V1 (V2 has no requests page).
- Gate at the last code commit: `tsc` exit 0, eslint clean on changed files (one
  react-refresh warning in `PaymentCard.tsx`), `yarn build` built, `run.mjs` 46 of
  46, `sweep.mjs` 600 of 606 (same 6 gaps), dash scan clean.

**Built this session, do NOT rebuild:**
- **V2 staff on prod at `/v2/`, opt-in per device** (PR #5 on `main`). Layout,
  flags and rollback note in `docs/ENVIRONMENTS.md` ("V2 staff on prod"). V1 stays
  the default at `/staff`. localStorage `staff-app-version` (`v1`/`v2`) is the
  choice; V1's `src/main.tsx` redirects a `v2` device before rendering, and if V1
  ever renders a `/v2` URL (GitHub Pages rollback, no nested 404) it resets to `v1`
  and goes back. V2 (`src/lib/staffVersion.ts`) shows "Use the old version" in the
  user menu, Settings and login when built with `VITE_V1_STAFF_URL`. V1's "Try the
  new version" button (dashboard and `StaffHeader`) is behind `VITE_OFFER_V2`, now
  `"false"`. Releasing newer V2 staff = PR moving `STAFF_V2_REF`.
- V2 under a base: leaving for the public site uses the real root, `/v2/` redirects
  to `/`, `staff.webmanifest` URLs are relative.
- Proxy `ALLOWED_ORIGIN` is a comma list (staging and `https://inktonermoore.ca`),
  deployed. Its service account is still DEV's: on prod the manager PIN is the
  staging PIN and `manager`-claim rules stay refused until a prod worker exists.
- Data safety (his rule: nothing deleted): shift delete archives to
  `deletedScheduleShifts`, a key board slot with content is copied to
  `deletedKeyBoard` before set or clear (both refuse if the copy fails); notes keep
  AI categories on edit in both V1 and V2; `seedKeyBoard.mjs` and
  `importKeyReference.mjs` are create-only and refuse a non `-dev` project without
  `--allow-prod`. Audit result (Codex): shared collections are compatible both
  ways; both versions replace whole docs on edit (old behaviour, last write wins).
- Card sales (Moneris option 1, staging only): a card payment record keeps
  `items`, `subtotal`, `tax`; the payment card shows "Type this on the card
  machine" and the amount; Receipts has a "Card sales" tab by day with CSV.

**Later the same day:** Parsa published the prod Firestore rules (V2 block as in
`docs/ENVIRONMENTS.md`; prod `scheduleShifts` is plain auth-gated, looser than DEV's
manager-claim rule on purpose, since no prod worker can mint a manager claim yet).
PR #6 merged: `VITE_OFFER_V2: "true"` and `STAFF_V2_REF` = `a51bfb3` (archives, card
sales). Deploy green; the live V1 bundle has the button, the live V2 bundle has card
sales. He was given the two DEV archive rules (`deletedScheduleShifts`,
`deletedKeyBoard`) to add; not confirmed.

**Data copied to prod (2026-10-21, Parsa's choice):** `scripts/copyDevToProd.mjs`
(create-only, `exists:false` precondition) copied DEV to prod: keyBoard 691,
keyReference 343, refillInventory 130, and (asked for later) keyInventory 398; a second dry
run shows all present. Prod key stock is now identical to DEV: its two old V1 keys (m1
`INV-JFKYC1`, KW1 `INV-PLGK4Z`) were archived to `deletedKeyInventory` and removed, at
Parsa's request. V1 shows the same 398 keys. Nothing
else copied (team, shifts, transactions stay DEV only). Firebase admin service
accounts are in keyvault as `westbrook_firebase_dev` (FIREBASE_SA_DEV) and
`westbrook_firebase_prod` (FIREBASE_SA_PROD). PR #7 put "Old version" in V2's top
bar (always visible) and released it.

**Waiting on Parsa:**
1. Done: Parsa added the two DEV archive rules (`deletedScheduleShifts`,
   `deletedKeyBoard`) the same day. Not yet exercised by a real delete.
2. Whether V2 becomes the default later (flip the `main.tsx` logic or the default).
3. A prod proxy worker: the prod service account is now in keyvault, so this can be built (manager PIN and `settings/shop` saves on prod).
4. Moneris: the terminal model, then whether to call Moneris about cloud mode
   (options and steps were given in chat; option 1 is what was built).
5. Everything under "Waiting" and "Not done" in the section below still stands
   (GitHub Pages removal about 2026-10-26, the tracked `.env` on `main`, ...).

**Not checked:** a signed-in session on prod V2 (no agent login); the payment card
and Card sales list with real rows (local Firestore refuses reads); the V1 note
edit with an AI category (type-checked only).

## Earlier (written 2026-10-21, exit of the Cloudflare hosting and inventory session)

**Next session is for:** building. Start rolling out the V2 staff side on prod, with an
easy button in the staff app to switch to V1 and back, because not every staff member is
comfortable with V2 yet. Not a numbered `PLAN.md` step (it has no completion markers).
Plan the URL layout and the data checks below first, ask Parsa the open questions, then
build.

**Parsa's words (2026-10-21):** "Next session, i want the start rolling in staff v2, but
not everyone is comfortable, so i want a easy button in the staff to switch to v1 and
vice versa. I don't think for db you'll have much problems bc any data that is in v2 is
in sections that doesn't exist in v1. Make sure no data from either version is deleted in
the mean time."

**Where things stand (observed 2026-10-21, at exit):**
- Branch `public-prod`, tree clean, level with its remote; `origin/dev` = `public-prod`
  (`9b8de41`), so staging has everything. This session added docs only (no `src` change).
- Prod `main` is at `1e920ca` (PR #4 merged; deploy run green, both hosting steps
  succeeded). `PUBLIC_REF` is still `962854d`.
- Open PRs: only #1 `docs-align-claude-md` (Sept 1, not this work).
- Gate as run at exit: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn build` built;
  `yarn build:public` built; dash scan on the docs touched clean. eslint and the parser
  scripts were not run (nothing under `src` changed).
- Live, resolved through Cloudflare DNS: `https://inktonermoore.ca/` 200,
  `https://www.inktonermoore.ca/` 301 to the apex, `https://studio.inktonermoore.ca/` 200.

**Built this session, do NOT rebuild:**
- **Prod is served from ITM's Cloudflare.** PR #4 adds a step to `main`'s deploy that
  uploads the same `dist/` to the Pages project `itm-site` (account `73a4f935...`,
  direct upload, repo secret `CLOUDFLARE_API_TOKEN`, which holds the same token as
  keyvault `westbrook_cloudflare_dev`). Parsa switched the DNS on 2026-10-19: the apex
  and `www` are proxied CNAMEs to `itm-site.pages.dev`, a wildcard Redirect Rule sends
  `www` to the apex keeping path and query, Always Use HTTPS is on. Both custom domains
  are active on `itm-site`. Same bundles and status codes as GitHub. Pages behaves like
  GitHub here: `/staff/*` gets `404.html` (the V1 app) with a 404 status;
  `/index.html` and `/404.html` 308 to `/` and `/404`. `docs/ENVIRONMENTS.md` has it
  and the rollback. A preview deployment `cftest` (demo config) sits on `itm-site`,
  harmless.
- **`docs/platform-move/INVENTORY.md`**: every Firebase collection, auth, outside calls
  and screens, for both V1 (`main`) and V2, written for the GrandITM platform session
  (which is matching it to its Phoenix backend; it may send work). No realtime
  listeners, no offline cache, no Cloud Functions, no Storage. Read it before the
  rollout: it is the map of shared data.

**Rolling out V2 staff: what a fresh agent must know before building**
- Today prod `/staff/*` is V1, served by `404.html`, and `/` is V2's customer page (the
  split, PR #2). V2 staff has only ever run on staging against the DEV Firebase. On prod
  it would hit the PROD Firebase, so every V2-only collection needs its auth-gated rule
  added to prod in the console first (Parsa's hands): `employees`, `scheduleShifts`,
  `transactions`, `settings`, `refillInventory`, `deletedRefillInventory`, `keyBoard`,
  `keyReference`, and the proxy's `accessPins` (admin only). The manager unlock goes
  and the AI chat go through the proxy worker, whose `ALLOWED_ORIGIN` in
  `proxy/wrangler.toml` is the staging origin only; prod needs its own origin and a
  check of which Firebase project the worker's secrets point at.
- **Parsa's "no shared data" is not quite right.** The inventory lists collections both
  versions use: `cartridgeOrders`, `orderStatus`, `notes`, `keyInventory`,
  `directoryLinks` and their `deleted*` archives. Some differ in shape: V2 notes from
  the AI use other categories (`General, Customer, Supplier, ...` against V1's
  lowercase `general, customer, ...`), V2 `keyInventory` adds `price`, `notes`,
  `cutCode`. Before rollout, check each shared collection so a record written by one
  version opens cleanly in the other (V1 must not crash or silently drop V2 fields on
  save). Tell Parsa what you find; do not "fix" stored data.
- **No data from either version may be deleted** (his rule). Check every delete path in
  V2 (`deleteDocument` callers) archives to its `deleted*` collection first as V1 does,
  that no seed or setup step overwrites a live document (`setDocument` replaces; a
  `keyReference` / `keyBoard` seed must never run over prod data), and that nothing
  migrates or rewrites V1 records.
- The switch: both staff builds must be on prod at once, with a button in each that
  goes to the other, remembered per device. The URL layout is the open question below.
  Releasing anything to prod is a PR to `main` and needs Parsa's go-ahead each time.

**Not done, carry into the next session:**
1. **GitHub Pages removal**, due about 2026-10-26 (a week after the 10-19 cutover), with
   Parsa's OK: a PR to `main` dropping the GitHub Pages steps and `public/CNAME`, then
   turn Pages off in the repo settings. Then send the GrandITM platform session one
   line that it is gone (it asked).
2. `main` tracks a `.env` (prod Firebase web config, bypass `false`). Not a leak (the
   values ship in the bundle), but it should leave the repo; prod needs a PR.
3. Optionally a dedicated prod Cloudflare token for the `CLOUDFLARE_API_TOKEN` secret
   instead of the dev-named one (Parsa makes it).
4. Everything under "Not done" in the 2026-10-18 section below still stands (the prod
   `settings/shop` rule, a staging shop-details save and receipt check, key board
   suspects, the 6 sweep gaps, the 320px wrap and rail email ellipsis).

**Constraints this session found (the older lists below still stand):**
- This repo owns only the apex, `www` and `studio` records in the inktonermoore.ca zone
  (now on ITM's Cloudflare, NS adele/armando). The GrandITM platform session owns the
  rest (`staging-api` to Fly, the `notify.` Resend records, MX/SPF/DMARC for MXroute,
  `demo.` and `ops.`). Tell it before any other zone change. No agent token here can
  edit DNS (the westbrook token reads Pages and zones only); DNS edits are Parsa's
  hands in the dashboard. Give him steps in a chat message, not in a `cx run ask`
  question: he did not see steps that were only referenced from the question.
- Pages custom domains on this zone need proxied (orange) records.
- This machine's resolver cached the old GitHub answer for days after the switch. Check
  the live site with `curl --doh-url https://cloudflare-dns.com/dns-query` or
  `--resolve`, not the local resolver.
- A Pages preview deploy's hostname can fail TLS for a few minutes after the first
  upload. Wait, do not debug.
- `main` and the commit `PUBLIC_REF` points at both track a `.env`; delete it in
  scratch clones before building so a test build uses the demo config.
- Push from this machine needs the credential override:
  `git -c credential.https://github.com.helper= -c credential.https://github.com.helper='!gh auth git-credential' push ...`

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- URL layout for the switch. Recommended: V2 at `/staff/*` (the default for everyone),
  V1 kept whole under its own path (e.g. `/v1/staff/*`), a button in each, and the
  choice remembered per device. Or V1 stays default and V2 is opt-in first. His call.
- Whether V2 is the default for everyone from day one, or opt-in per device.
- The prod Firebase rules for the V2 collections listed above (his hands in the
  console), and the prod config for the proxy's manager unlock.
- The GitHub Pages removal date (item 1).
- The open questions in the 2026-10-18 section below.

**Working rules:** environment and gate as in the project entry and the sections below.
Before every commit: `tsc`, eslint on the changed files, `yarn build`, `yarn
build:public` when anything the customer page imports changed, the dash scan, and for
anything under `src/ai` or `lib/keyReference.ts` both parser scripts, one at a time. One
commit per change he asks for; push the branch and fast-forward `dev`. Anything that
touches `main` needs his go-ahead first. A new working branch for the rollout, off
`public-prod`.

**Still placeholder, must not reach a customer:** the whole V2 staff side until the
rollout checks above are done, `purchase` with no executor (Moneris not wired), the
install manifest and device lock untried on a real device. Nobody has confirmed
`contact@inktonermoore.ca` receives mail, and the live page shows it.

## Earlier (written 2026-10-18, exit of the carried fixes and prod split session)

**Next session is for:** building, from Parsa's notes after he tries the live customer
page and staging. If he brings none, the open items under "Not done" below. Not a
numbered plan step (`PLAN.md` has no completion markers).

**Prod is no longer untouched.** Read this before anything that goes near `main`.

**Where things stand (observed 2026-10-18, at exit):**
- Branch `public-prod` (off `carried-fixes`, off `phone-audit-fixes`). Tree clean, level
  with its remote. `origin/dev` is fast-forwarded to it, so staging has all of it.
  `carried-fixes` is merged into it and needs nothing.
- **Prod `main` is at `ccf84a8`** (PR #2 then PR #3, both merged by this session with
  Parsa's go-ahead). Prod serves V2's customer page at `/` and the unchanged V1 staff
  app at every `/staff` URL. Checked live in a real browser after both releases; the
  V1 staff bundle hash (`index-DVzs4f8M.js`) did not change with PR #3.
- Open PRs: only **#1 `docs-align-claude-md`** (Sept 1, not this work).
- Gate as run at exit: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn build` built;
  `yarn build:public` built; `run.mjs` 46 of 46; `sweep.mjs` 600 of 606, 0 missed, 6
  known gaps; eslint on every `src` file changed since `phone-audit-fixes` shows only
  the old `any` at `ThemeContext.tsx:6` and two warnings; dash scan clean.

**Built this session, do NOT rebuild:**
- **The prod split** (PR #2). `main`'s `deploy.yml` builds V1 as before, then checks out
  this repo at the commit pinned as `PUBLIC_REF` (now `962854d`, on `public-prod`),
  runs `yarn build:public` (`public.html`, `src/public-main.tsx`,
  `vite.public.config.ts`, output `dist-public/` with `index.html` and
  `assets-public/` only) and copies it over V1's `dist/`. Guards: the copy fails if it
  would replace any V1 file but `index.html`; `404.html` and `CNAME` are checksummed; the
  job fails if `/` is not the customer page. V1's `/` route reloads from the server when
  `VITE_SPLIT_PUBLIC` is set (logout and "Back to public site" land on the new page).
  `src/public-main.tsx` sends `/index.html` to `/` and any other path to the server.
  `docs/ENVIRONMENTS.md` records it. Rollback is reverting PR #2's merge.
- **Releasing a newer customer page** = a PR to `main` that moves `PUBLIC_REF` to a
  commit on `public-prod` (PR #3 is the model). It deploys prod: ask Parsa first, every
  time. Staff-side V2 work still never reaches prod.
- **The studio is live at `https://studio.inktonermoore.ca`**: its own Pages project
  `itm-studio` (production branch `main`, direct upload), custom domain active, CNAME
  `studio` to `itm-studio.pages.dev` at Porkbun (Parsa added it). `studio/README.md` has
  both deploy commands. The `noindex` meta is gone; the staging alias still gets
  `X-Robots-Tag: noindex` from Cloudflare.
- Customer page: a Staff login link in the header (icon only under 640px); websites as a
  fifth service (hero chip, service row with a "Visit the studio" link, `site` drawing in
  `ServiceArt.tsx`, page descriptions); a small studio section above the footer
  (`StudioBand.tsx`, the CMY plates as its mark); hero labels centred under their icons,
  on desktop three on top and two under the gaps; service rows stacked up to 1024px with
  the drawing beside the description, so every title is one line from 360px up (320
  still wraps "Websites for small businesses"). `STUDIO_URL` is the real domain.
- Parser and staff fixes (on staging only): a typed follow-up with "also", "add",
  "plus", "too" or a leading "and" adds to a shift slip's days, without a cue it replaces
  them with all the typed days; day spans fill in ("oct 8-10", "oct 30 to nov 2",
  "mon-fri"; a span needs a month named, so "10-6" stays a time range); "mon-fri" is not
  read as part of a name; "canada post keys" narrows to keys whose reference mentions it,
  else answers as the mailbox kind; "do you have <kind> keys" is a stock question
  offline; the theme read is guarded; Escape closes the phone drawer; Packing's first
  input is higher on a phone; XL price is full width; the account email breaks after the
  @; the empty Timesheet pill stays in view.

**Not done, carry into the next session:**
1. Prod has no `settings/shop` rule (text in `docs/ENVIRONMENTS.md`). The live page reads
   it, is refused quietly and shows the built-in shop details. Parsa adds it in the
   Firebase console if he wants editing on prod.
2. A real shop details save on staging, then a receipt PDF with the saved address and
   thank-you line. Needs a staging login, which no agent has.
3. The key board suspects listed in the 2026-10-11 section below. Each needs someone to
   look at the physical key; fixes go in through the Inventory board, not the seed.
4. Known sweep gaps (6): counted key copies ("cut 2 keys") and refill quantities need a
   quantity field on those slips (Parsa's call); a second box of the same kind on a
   shipping line is not counted.
5. "Websites for small businesses" wraps at 320px wide; and on the 73px desktop rail the
   account email still ends in an ellipsis.

**Constraints this session found (the older lists below still stand):**
- A sweep case with a fixed calendar date breaks when the week moves on. Work the
  expected date out from today, as `COMING_MON_FRI` in `corpus.mjs` does.
- Codex is back (it ran a review and a build on 2026-10-15). Its earlier quirks below
  still apply: read every diff for unasked changes.
- `wrangler pages deploy` needs node on PATH (it failed once without it).
- The staging Pages project builds every pushed branch as a preview, `main` included;
  those `main` previews fail (V1 lacks what the staging build expects) and are harmless.
  Never point its production branch at `main`.
- The canonical staging URL can lag a few minutes behind a finished `dev` deployment.
  Check the deployment's own URL, or the served bundle, before telling Parsa it is up.
- The Playwright tool writes screenshots and logs into the repo (`.playwright-mcp/`, the
  repo root). Tell helpers to move them to `/tmp` and leave `git status` as found.
- Scratch clones for testing a deploy get a copy of `.env`; delete them afterwards.

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- His verdict on the live customer page, the studio section and the header link.
- Whether to add the prod `settings/shop` rule (item 1).
- Whether a sixth service comes later. He chose five on 2026-10-15; printing and copies
  was the recommendation, packing supplies the runner-up.
- Whether "do you have <kind> keys" should stay a stock question offline.
- Whether slips get a quantity field (item 4).
- Still open from the section below: his verdict on the 2026-10-11 work on a real phone,
  half hours or a closed day in the shop hours, which key board suspects are real, and
  the older carried list.

**Working rules:** environment and gate as in the project entry and the sections below.
Before every commit: `tsc`, eslint on the changed files, `yarn build`, `yarn
build:public` when anything the customer page imports changed, the dash scan, and for
anything under `src/ai` or `lib/keyReference.ts` both parser scripts, one at a time. A
misread line goes into `corpus.mjs` first. A visual change gets a browser pass at 390
and 1280. One commit per change he asks for; push the branch and fast-forward `dev`
(`git push origin <branch>:dev`) with the credential-helper override below. Anything
that touches `main` needs his go-ahead first.

**Still placeholder, must not reach a customer:** the whole V2 staff side (staging
only), `purchase` with no executor, the install manifest and device lock untried on a
real device. The public email `contact@inktonermoore.ca` now has MX records (mxrouting)
but nobody has confirmed the mailbox receives mail, and the live page shows it.

## Earlier (written 2026-10-11, exit of the phone audit and settings session)

Its "Not done" items 1, 4 and 5 were done on 2026-10-11 and 2026-10-15 (see START HERE).

**Next session is for:** building, from Parsa's notes after he tries this session's work
on staging and on his phone. If he brings none, the open items under "Not done" below.
Not a numbered plan step (`PLAN.md` has no completion markers).

**Codex is out of usage for the whole of the next session** (Parsa, 2026-10-11). Send
builder work to `builder-claude` and reviews to `codex-claude` from the start; do not
spend a call finding out.

**Where things stand (observed 2026-10-11, at exit):**
- Branch `phone-audit-fixes` (off `phone-polish`), 8 code and test commits plus handoff
  commits. Tree clean, level with its remote. `origin/dev` is fast-forwarded to it and
  the Cloudflare Pages check on `73c51f7` (the last commit before this handoff, same
  `src`) completed with success, so staging has all of it. **Prod `main` untouched**
  (`0ffa16c`).
- Open PRs: only **#1 `docs-align-claude-md`** (Sept 1, not this work). Nothing from
  this branch is in a PR; nothing is merged to `main`.
- Gate as run at exit: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn build` built;
  eslint on every `src` and `scripts` file changed since `phone-polish` shows 6 errors,
  all the old `no-explicit-any` ones (four in `StaffCartridges.tsx`, two in
  `CartridgeLineFields.tsx`), and 4 react-refresh warnings; `scripts/parser-tests/run.mjs`
  45 of 45; `sweep.mjs` 571 of 578, 0 missed, the same 7 known gaps; dash scan on the
  branch's added lines clean.
- **DEV rules changed, by Parsa:** he says the `settings/shop` rule (text in
  `docs/ENVIRONMENTS.md`) is now in the DEV Firebase project. Not seen or tested by an
  agent. Prod does not have it. No DEV data changed. No secrets written anywhere.
- Checked in a real browser on the local dev server with the auth bypass: the phone
  audit fixes at 390 wide in light (and 1440 for Receipts, Notes, Timesheet, AI);
  Settings at 390 in light and dark, including the shop details form, its validation,
  the failed save and Cancel; the customer page reading a cached phone, email and hours
  at 1280; the shift slip calendar at 390 and 1440, light and dark; the routing of the
  vague stock questions.
- **Not checked:** anything on a real phone; anything on staging beyond the build
  passing; a real save or read of `settings/shop` (now possible on staging, since the
  rule is said to be in); the stock replies against real inventory and `keyReference`
  rows; the Inventory board row buttons (the local board is empty); dark mode for the
  phone audit fixes; print output and a receipt PDF built from saved shop details.

**Built this session, do NOT rebuild:**
- Phone audit, the ten ranked items from the section below: forms start higher (first
  field at 242 to 265px on Receipts, Cartridges and Notes, 312 on the two Inventory
  forms; was 330 to 470), a `Field` is full width on a phone unless `half`, add-row
  buttons, delete icons, filter chips, board filters and the tax preset select are 44px,
  the empty band above taxes is gone on the key and refill receipts (at every width),
  search placeholders are short, the Notes add form is white, tab, tile and shortcut
  labels are 1px larger, the open-now line wraps, and the Timesheet calendar scrolls
  sideways inside itself with the hour rail pinned (it already opened on List on a phone).
- Audit item 8 needed no change: the slip's Confirm bar is a flex sibling of the
  scrolling body, so nothing sits under it. A padding fix was tried and removed (it only
  added 112px of empty space). Do not add it again.
- Settings: switches are normal size in label-left rows (the old ones had `h-11` on the
  Switch, which made a 44px blob), "Tools on the rail" is one row of toggle chips, the
  phone number is in the body face.
- Shop details are editable by a signed-in manager. `lib/shopSettings.ts` is a small
  store: built-in defaults, a localStorage cache (`shop-settings-cache`), one Firestore
  document `settings/shop` (phone, email, week, addressLines, thankYou, updatedAt; all
  public facts, nothing else may go in it). `useShopSettings()` in components,
  `getShopSettings()` elsewhere. The customer page, the rail's open-now line, the receipt
  PDF (`simpleReceipt.ts`) and `ReceiptCard.tsx` read it. `PHONE_DISPLAY`, `PHONE_HREF`,
  `EMAIL`, `WEEK`, `STORE_ADDRESS` and `THANK_YOU` no longer exist. GST and the shop name
  stay fixed on purpose. Hours are whole hours and every day is open.
- The customer Hours chart scales its bars from the week's earliest opening to its latest
  closing (10 to 9 with today's hours, so it looks as before).
- Shift slips: the Day(s) and Day rows are a calendar (`components/ai/DayPicker.tsx`,
  pure helpers in `dayPickerValue.ts`, field kind `days`, `multiple` on the add-shift
  spec). The stored value is ISO local dates, which `parseDays` already reads.
- Stock questions by kind: `extractKeyKind` in `extract.ts` maps everyday words (mailbox,
  padlock, house, car, cabinet, office) to the reference `category`; `rankInventory` also
  matches reference text (fits, system, keyway), so "master lock keys" and "schlage keys"
  work. Replies give the count and up to six codes (`inventoryKeysMessage`); a bare
  "keys" gives counts by kind (`inventoryKeysSummary`). Make and code questions keep
  their old order. A kind beside "key" is a stock question only with no number, price or
  sale word, so "2 mailbox keys 5.99" stays a sale.
- Key board audit (Codex, read-only, over `scripts/keyBoardSeed.json` and the vetted
  reference; spot-checked against the seed). Nothing was changed: the board lives in
  Firestore and each fix needs a look at the physical key. 154 of the board's codes have
  no identified reference. Likely wrong, most certain first:
  - Notes saved as key names: C5 "nickel", C6 "brass", B33 / C50 / D7 / F30 "same as ...",
    D34 "mostly B74-P", "one normal B74 also present", I18 and J15 "longer than ...",
    I15 "Yale key" / "marked SA".
  - A74 "Inco 100AM" should be Ilco 100AM. E72 "4IE / 41E" and J55 "0IJB / 01JB / OIJB"
    are one key written two or three ways.
  - Probable slips, check the stamp: B2 A114F (A1114F), B25 and B26 1365L / 1365V
    (1635L / 1635V), C48 and C49 T040 / T037 (TO40 / TO37, letter O), the 01122 family at
    A1 to A3, A24, B28, I12 (O1122, letter O), C26 and C28 BUE1 / BUE2 (BAU1 / BAU2),
    D42 H064 (H64), H24 R100103M and C65 R1-003M (R1003M), H21 15558 (1558 or 1555B),
    I12 Y1023 (Y103), J74 CO1O8 (CO108), E2 0089 (CO89), D3 C009 (CO9), E24 TMA8 (TM8).
  - Unsure: B64 and G69 "KWT" (KW1?), F41 HY-10 / HY-14 and G38 HY12 / HY16 (two different
    blanks in one slot), F12 JMA SC22, F14 "(C)SC11 145G", C3 01041J, A29 D01M, E92 CO35.
  - Dictated but missing from the slot: J53 (FIC1, FCS1D, U1-2-2), J54 (#66), J28 (CB11).
  - 76 codes hang in more than one place (for example KW1 at J57, J71, J72); some of that
    is colour variants.

**Not done, carry into the next session:**
1. A typed "also oct 22" on a shift slip replaces the picked days; it should add to
   them (`src/ai/followup.ts` or wherever a follow-up sets `days`). Tapping works.
2. Try a real shop details save on staging, then a receipt, to see the saved address and
   thank-you line on the PDF. Add the rule to prod before any of this reaches `main`.
3. The key board suspects above: nothing was changed. Each needs Parsa or staff to look
   at the key; fixes go in through the Inventory board (Firestore), not the seed file.
4. Left as seen from the phone pass: Receipts Packing starts with its supply chips, so
   its first input is at 459px; XL price sits alone on a half row on Inventory add
   refill; the account email in the drawer truncates; the "No shifts this week" pill
   clips at the calendar's right edge until scrolled; Escape does not close the phone
   drawer; "Canada post key" keeps "canada post" as a required word, so it finds nothing
   unless a reference mentions it.
5. `ThemeContext.tsx` parses `staff-theme-v2` without a guard, so a hand-edited value
   throws on load. Seen by a helper, not looked into.

**Constraints this session found (the older lists below still stand):**
- A helper that reports ENGINE_LIMIT may still have written files. Codex said "nothing
  was done" on the day picker and had in fact written all of it. Run `git status` before
  resending a task, or the twin builds on top of half a change.
- Codex makes unasked changes inside an asked one: it rescaled the customer Hours chart
  to 24 hours, removed `half` from action fields (stranding delete buttons on their own
  row), reordered make results, and expressed "remove the empty band" as phone-only.
  Read every diff for things the spec did not ask for.
- The phone audit's wording was not always the real problem: "fields sit under the
  Confirm bar" was ordinary scrolling, and "the calendar clips" was a grid that already
  scrolled. Measure in a browser before fixing an audit line.
- `rankInventory` builds one `order` array per row; every row in one sort must use the
  same shape, or the comparison is meaningless.
- A background dev server is stopped at its time limit and can also die sooner. Check
  port 8080 before every browser pass.
- Locally the manager dialog offers "Set the manager PIN" (4 to 8 digits); any PIN turns
  manager mode on for that page load, and it is lost on reload.
- The Playwright helper can write a bad value to `staff-theme-v2` and blank the page.
  Tell it the exact values (`true` or `false`).

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- Answered 2026-10-11: shop details should be editable by a manager. Built.
- His verdict on this session's work once he has tried it: the form spacing on a phone,
  the rail chips, the shop details form, the shift calendar, the stock replies.
- Whether hours need half hours or a closed day. Lands in `lib/shopSettings.ts`,
  `storeInfo.ts` (`openState`), `Hours.tsx` and the Settings form.
- Whether typed "also <day>" should add to the picked days (item 1 above).
- Which key board suspects are real. Lands in the DEV `keyBoard` collection.
- Still open from the section below: his real-phone verdict on typing in AI Mode, the
  white gap, the user menu, install and the fingerprint lock; device lock or a real
  passkey; the per-kind counts on the Inventory review chips; "do you have" as a stock
  cue offline; and the carried list there.

**Working rules:** environment and gate as in the project entry and the sections below.
Before every commit: `tsc`, eslint on the changed files, `yarn build`, the dash scan,
and for anything under `src/ai` or `lib/keyReference.ts` both parser scripts, one at a
time. A misread line goes into `corpus.mjs` first. For a visual change, a browser pass
on the dev server at 390 wide. One commit per change he asks for; push the branch and
fast-forward `dev` (`git push origin <branch>:dev`). Push needs the credential-helper
override in the sections below.

**Still placeholder, must not reach a customer:** unchanged from the sections below
(`STUDIO_URL` on its staging host, the public email with no mailbox, the whole rehaul on
staging only, `purchase` with no executor, the install manifest and device lock untried
on a real device). New: prod has no `settings/shop` rule, so on prod the shop details
would show the built-in values and refuse a save.

## Earlier (written 2026-10-10, exit of the phone polish session)

**Next session is for:** building. First the phone audit fixes listed under "Not done"
below (the findings are already ranked, nothing to re-investigate), then Parsa's notes
from trying this session's work on his phone. Not a numbered plan step (`PLAN.md` has no
completion markers).

**Where things stand (observed 2026-10-10, at exit):**
- Branch `phone-polish` (off `staff-forms-tabs`), 13 code commits plus this handoff.
  Tree clean, level with its remote. `origin/dev` is fast-forwarded to it and the
  Cloudflare Pages check on `46bbe3b` completed with success, so staging has all of it.
  **Prod `main` untouched** (`0ffa16c`). Tag `pre-phone-polish` (pushed) is the state
  before this session.
- Open PRs: only **#1 `docs-align-claude-md`** (Sept 1, not this work). Nothing from
  this branch is in a PR; nothing is merged to `main`.
- Gate as run at exit: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn build` built;
  eslint on every file changed since `staff-forms-tabs` 0 errors, 4 react-refresh
  warnings; `scripts/parser-tests/run.mjs` 36 of 36; `sweep.mjs` 551 of 558, 0 missed,
  the same 7 known gaps; dash scan on the changed files clean.
- Checked in a real browser on the local dev server with the auth bypass, at 360 and
  390 wide: the customer hero (labels above the fold, three pills on one row, the
  anchors, the phone number, the key drawing), the staff shell (document does not
  scroll, drawer foot visible down to 560 tall, 16px chat box, one-row workspace
  header), Settings (every section, hidden tiles, dark), the manager controls in the
  chat, the new shortcuts on desktop and phone in light and dark, and the device lock
  through 14 scenarios with Chrome's virtual authenticator (enable, lock on a fresh
  session, failed and hung prompts, password fallback, repair, turn off, idle re-lock,
  the route-escape case, and that `/` gets no manifest or app tags).
- **Not checked:** anything on a real phone (the keyboard and browser-bar fixes cannot
  be reproduced on desktop; Parsa has to try them); install on Android or iOS; a real
  fingerprint or Face ID; anything on staging beyond the build passing; Directory
  colours and Arrange with real tiles, and the stock lookup against real inventory and
  `keyReference` rows (local Firestore rejects reads); a real manager PIN (locally the
  dialog shows the first-time "Set the manager PIN" form and the worker is not
  reachable); print output.
- No DEV data or rules changed. No secrets written anywhere.

**Built this session, do NOT rebuild:**
- Customer page: phone hero padding, the key drawing's shaft end (`ServiceArt.tsx`),
  three pills in the hero (`#parcel-tracker`, `#refill-status` anchors in
  `CounterTools.tsx`; short labels under `sm`), and the Find us phone number is no
  longer mono (the mono space read as two spaces).
- Shell on a phone (`StaffShell.tsx`, `index.css`, `index.html`): the shell height is
  `--staff-vh`, set from `visualViewport` (times `scale`, so pinch zoom does not shrink
  it); `html.staff-shell-active` locks the document from scrolling; html and body are
  painted `--pub-counter`; the viewport meta has `interactive-widget=resizes-content`;
  `<main>` is `overflow-hidden` on the chat route. The drawer's close button is passed
  into `TileRail` as `onClose` and sits beside the shop name; the rail's tiles scroll
  and the user menu is pinned at the foot. `ArtifactRail` takes `onBack` / `backLabel`
  for the phone sheet.
- `FormKit` inputs and the composer are 16px under `md` / `sm` so iOS does not zoom.
- Directory: `CHIP_COLORS` (a literal table) draws the saved `colorKey`; "Arrange" mode
  holds move earlier / later, edit and delete, and normal tiles are plain links. Order
  is the `order` field, renumbered 10, 20, 30 on the first move. Admin cards keep the
  single Admin badge.
- Settings is a page at `/staff/settings` (`StaffSettings.tsx`, not a rail tile):
  Appearance, This device (install, fingerprint lock), AI Mode (shortcuts default),
  Tools on the rail (`useHiddenTiles`, localStorage `shell-hidden-tiles`, display only,
  never a route guard), Manager, Shop details (read-only), Account.
- Manager sign-in from the chat: a lock button in the chat header, the whole-message
  words `manager`, `manager sign in`, `manager login`, `unlock`, `sign in as manager`
  and `lock`, `manager off`, `lock manager` (`chatWords.ts`), and the "Schedule locked"
  card re-runs the refused intent after the PIN is accepted
  (`promptUnlock({ onUnlocked })`). `ManagerPinDialog` now lives in `components/shell/`.
  The server check is unchanged.
- Shortcuts (`QuickActions.tsx`, `quickActionSpecs.ts`): one group of ten icon chips.
  Ship inserts `ship`, Keys `key cutting`, Refill `refill`, Sale `receipt`, Note
  `note`, Stock `where is`; Open orders and Who is in send straight away; Track and
  Packing are toggles that open a second row. Purchase is no longer offered (it has no
  executor). Adding packing holds the row open (`holdOpen` in `Composer.tsx`).
- Parser: a `1Z` token of 8 to 20 characters with 6 digits is a UPS number; on a
  shipping line the longest leftover code that is not the phone, price or order id is
  the tracking number; a two-word name after receipt / ship / refill and before a city
  or phone is the customer.
- Stock questions: vehicle makes (`extract.ts`), a cleaned query, `rankInventory` and
  the empty message in `lib/keyReference.ts` (pure, tested in `run.mjs`), references
  loaded once per session before ranking. A make beside "key" is a stock question only
  in question shape; a line with a price, count, code, sale verb or "for" stays a sale.
- Install: `public/staff.webmanifest` (scope `/staff`, start `/staff/ai`), icons in
  `public/icons/`, tags added only while a staff page is mounted
  (`useStaffAppMeta.ts`), `installPrompt.ts`. No service worker, on purpose.
- Device lock: `lib/deviceLock.ts` and `DeviceLockGate.tsx` (inside `ProtectedRoute`,
  outside the manager and AI providers, which now wrap only the shell). Opt-in, keyed
  on uid, record in localStorage `staff-device-lock`. It is a device check over the
  saved Firebase session, not a server-verified sign-in; the file says so.

**Not done, carry into the next session (phone audit, from 52 screenshots at 390 wide
in `.playwright-mcp/audit/`, ranked):**
1. The Timesheet calendar shows Sunday to Tuesday and clips the rest. Open on List on a
   phone, keep Calendar reachable.
2. First field starts 330 to 470px down on the Receipts forms, Cartridges new order,
   Notes add, Inventory add key and add refill. Tighten the page header, card heading
   and section gaps on a phone (`ToolPage.tsx`, `FormKit.tsx`: one fix, many screens).
3. Paired fields about 130px wide; a select reads "Select…". Selects and descriptive
   fields full width under `sm`, pairs only for short numbers.
4. "Add cartridge", "Add shipping item", "Add tax", row delete icons, Directory
   category chips and the Inventory board filters are 36 to 40px tall. Make them 44.
5. An empty band between two dividers above taxes on the refill and key receipts.
6. Search placeholders clipped on Inventory board and refills; shorten them.
7. The open-now line in the drawer truncates; allow two lines.
8. The slip's last fields sit under the Confirm bar until scrolled; add bottom padding.
9. Tab, tile and "Shortcuts" labels are small for older staff; a modest bump.
10. The Notes add form uses a tinted surface where the other add forms are white.
The Directory add dialog was flagged as cut off but its second capture shows Save and
Cancel after scrolling, so it only needs a look, not a rebuild.

**Constraints this session found (the older lists below still stand):**
- A builder report can pass its own tests and still break neighbours. The first stock
  lookup fix turned key sales that name a make into stock questions; only comparing
  fresh lines against `HEAD` caught it. After any parser change, run sale lines and
  question lines of your own through `sweep.mjs "line"` before and after.
- Run the parser scripts one at a time; their temp bundle names collide in parallel.
- The Directory tints are literal Tailwind classes with `dark:` variants on purpose
  (they are data colours, like the category badges). Never build them by interpolation.
- Editing `src/ai/context.tsx` or the providers under a running dev server throws
  `useAiMode must be used within an AiModeProvider` until a full reload. It is an HMR
  artefact, not a bug; reload before judging a browser check.
- Chrome's virtual authenticator works for the lock through Playwright:
  `page.context().newCDPSession(page)`, `WebAuthn.enable`,
  `WebAuthn.addVirtualAuthenticator` (ctap2, internal, user verification). Keep the
  session on `page`, not `globalThis`.
- Helpers saving screenshots must be told the folder; one wrote PNGs into the repo root.
- The lock's `rpId` is the hostname, so a lock set up on `ink-toner-moore.pages.dev`
  does not carry to `inktonermoore.ca`. The password still gets in, and Settings can
  set it up again after a password sign-in.

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- His verdict from a real phone on: typing in AI Mode, the white gap, the hidden user
  menu, install, and the fingerprint lock. Lands in `StaffShell.tsx` and the lock files.
- Whether the device lock is enough or he wants a real passkey sign-in. That needs a
  Firebase service-account key on the worker, which he owes. Lands in `proxy/` and
  `lib/deviceLock.ts`.
- Whether shop-wide settings (tax rate, receipt footer) should be editable. Needs a
  `settings` document and an auth-gated rule he adds in the Firebase console.
- Whether the per-kind counts on the Inventory review chips should go too (only the
  tab's count was removed).
- Whether "do you have ..." should be a stock cue in the offline parser (today it falls
  to the model).
- Carried from the section below: his verdict on the forms and tabs, which shift list
  he meant, the studio link's wording, the key line markers, the Hours totals, the
  `contact@inktonermoore.ca` mailbox, when the redesign goes to prod, the studio copy
  and domain, the tracker comma fix on prod, parcel tax leaving Canada, a staging test
  login in keyvault, stat holidays.

**Working rules:** environment and gate as in the project entry and the sections
below. Before every commit: `tsc`, eslint on the changed files, `yarn build`, the dash
scan, and for anything under `src/ai` both parser scripts. A misread line goes into
`corpus.mjs` first. For a visual change, a browser pass on the dev server at 390 wide.
One commit per change he asks for; push the branch and fast-forward `dev`
(`git push origin <branch>:dev`). Push needs the credential-helper override in the
sections below.

**Still placeholder, must not reach a customer:** unchanged from the section below
(`STUDIO_URL` on its staging host, the public email with no mailbox, the whole rehaul
on staging only, `purchase` with no executor). New: the install manifest and the device
lock are staging only and untried on a real device.

## Earlier (written 2026-10-10, exit of the forms and tabs session)

**Next session is for:** building, from Parsa's notes on the forms, tabs and the
grouped shift list once he has looked at staging. He asked for the forms and tabs on
judgement ("do them all") and has not given a verdict on any of it. Not a numbered plan
step (`PLAN.md` has no completion markers).

**Where things stand (observed 2026-10-10, at exit):**
- Branch `staff-forms-tabs` (off `staff-rehaul`), tip is this handoff commit; the last
  code change is `24c3049`. Tree clean, level with its remote. `origin/dev` is
  fast-forwarded to the branch and the Cloudflare Pages check on `2198942` (same `src`)
  completed with success, so staging has all of it. **Prod `main` untouched**
  (`0ffa16c`). Tag `staff-pre-forms-tabs` (pushed) is the state before this session.
- Open PRs: only **#1 `docs-align-claude-md`** (Sept 1, not this work). Nothing from
  this branch is in a PR; nothing is merged to `main`.
- Gate as run at exit: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn build` built;
  eslint on every `src` file changed since `staff-rehaul` shows 7 errors, all the old
  `no-explicit-any` ones (four in `StaffCartridges.tsx`, two in
  `CartridgeLineFields.tsx`, one in `ThemeContext.tsx`), and 3 react-refresh warnings;
  `scripts/parser-tests/run.mjs` 30 of 30; dash scan on the changed files clean.
  `sweep.mjs` not run (`src/ai` was not touched).
- Checked in a real browser on the local dev server with the auth bypass: the forms
  listed below at 1440 and 390 wide in light, four in dark; no staff page scrolls
  sideways at 390; arrow keys move between tabs; the customer footer at 1280 and 390;
  the grouped Hours list at 1440 and 390 with seven seeded sample shifts.
- A second reader (Codex) went through the forms and tabs diff for behaviour changes in
  two passes. Its real findings are fixed (tabs had lost their link to their panels;
  the shift dialog refused breaks that are not a multiple of 5). The footer link and
  the Hours list grouping were not given a second read.
- **Not checked:** the Timesheet shift dialog and the Cartridges receipt dialog in a
  browser (the first needs a manager PIN, which needs Firestore; the second needs an
  order); the login page; any list with real rows; anything on staging beyond the build
  passing; print output; the first code commit (`4c0a4bf`) built on its own.
- No DEV data or rules changed. No secrets written anywhere.

**Built this session, do NOT rebuild:**
- `src/components/shell/FormKit.tsx`: `FormSection`, `FieldGrid` (12 columns from
  `sm`, 2 on a phone), `Field` (label, `required`, `optional`, `hint`, `error`, `span`,
  `half`), `ItemCard`, `AddRowButton`, `FormActions`, and `useFormClasses()` for the
  44px input, textarea, mono and button classes. Every staff form is laid out with it;
  a new form should be too.
- `SegmentedTabs` (`shell/ToolPage.tsx`) is the one tab control: ink fill on the active
  tab, equal columns with icon over a short label on a phone (`shortLabel`), arrow
  keys, and `idBase` to tie tabs to panels. Page-level tabs go in `ToolPage`'s `tabs`
  slot under the title, not inside the card. `FilterChips` is for filters (Directory
  categories, Inventory review kinds).
- Rolled out to: the five Receipts forms, Cartridges new order and its receipt dialog,
  Notes (category is now a shadcn Select through RHF `Controller`), Inventory add key
  and add refill, the Directory site dialog, the Timesheet shift dialog and team add
  row, the manager PIN dialog, login, and the parcel cards on the slip
  (`ShipmentItemsEditor.tsx`). The slip's own ledger rows (`ConfirmationCheck.tsx`)
  were left as they are on purpose: click-to-edit rows are the slip's identity.
- Two behaviour changes, both on purpose: Enter saves the shift dialog (it is a form
  now, with `noValidate` so a 12 minute break still saves), and Directory and
  Cartridges show the reason under the field when a submit is refused.
- From Parsa's lineup, same session: a footer link on the customer page to the studio
  site ("Websites for small businesses", `STUDIO_URL` in `lib/storeInfo.ts`), and the
  Hours tab's shift list grouped under a bar per week (with the week's total) and a
  heading per day. The Schedule tab's List view already had a rule per day and shows
  one week, so it was left alone; Parsa was told and may still mean that one.

**Constraints this session found (the older lists below still stand):**
- Wrapping a dialog in a `<form>` turns on the browser's own checks (`step`, `min`).
  Add `noValidate` when the handler already validates.
- `TabsContent` still comes from Radix on Receipts and Inventory; its `id` and
  `aria-labelledby` are set by hand to match `SegmentedTabs`' `idBase`.
- To see a list that needs Firestore rows locally, expose the state setter on `window`
  for one run, seed it from the browser, then delete the line.
- A dev server started in the background by a helper is stopped at its time limit
  (about 30 minutes). Check port 8080 before a browser pass.
- The Gemini helper cuts off a long report; ask it for under 900 words. Told to edit
  one file only, Codex copied a shared component into it instead of saying so; name
  every file a change needs.
- Codex still writes very long JSX lines. `StaffReceipts.tsx` had a formatting pass;
  the other rebuilt files did not get more than their old share.

**Still open on the staff side (act on cold):**
- Key receipt lines mark model and price as needed on every line, though only one
  complete line is required. Parsa was asked whether to drop the marker.
- The Hours tab still shows each total twice ("34h 15m" and "34.25 h"). Ask Parsa.
- Directory still shows edit and delete icons on every tile.
- The Purolator wordmark, the standalone deep-link headers, and the Timesheet calendar
  running to the right edge at 390 wide. (The Receipts tab strip is fixed. The
  Cartridges search placeholder was shortened; not looked at again at 390.)

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- His verdict on the forms and tabs, and on the earlier direction (one-colour tiles,
  ink buttons, display titles). Lands in `DESIGN-SPEC.md` and the files above.
- Which shift list he meant for the separators, if not the Hours one. Lands in
  `StaffTimesheet.tsx`.
- The wording and place of the studio link. Lands in `PublicFooter.tsx`.
- The key line markers and the Hours totals, above.
- Carried: the `contact@inktonermoore.ca` mailbox, when the redesign goes to prod, the
  studio copy and domain, the tracker comma fix on prod, parcel tax leaving Canada, a
  staging test login in keyvault, stat holidays.

**Working rules:** environment and gate as in the project entry and the sections
below. For a visual change: `tsc`, `eslint` on the changed files, `yarn build`, the
dash scan, then a browser pass on the dev server. One commit per change he asks for;
push the branch and fast-forward `dev` (`git push origin <branch>:dev`) so he can look
on his phone. Push needs the credential-helper override in the sections below.

**Still placeholder, must not reach a customer:** `STUDIO_URL` points at the studio's
staging address (`studio.ink-toner-moore.pages.dev`, still `noindex`); it must become
`studio.inktonermoore.ca` before the customer page reaches prod. The rest is unchanged
from the sections below: the public email does not receive mail yet, the whole rehaul
is on staging only, and `purchase` still has no executor.

## Earlier (written 2026-10-10, exit of the staff rehaul session)

**Next session is for:** building. A UI/UX pass on every form and every tab control on
the staff side. Not a numbered plan step (`PLAN.md` has no completion markers).

**Parsa's closing notes, in his own words (2026-10-10):**
> For next session:
> The forms (all of them) ui/ux can be better for sure
> Same with all tabs for sure tbh

How this session reads them (an interpretation, not his words; show him one form and
one tab control early before doing all of them):
- This session changed the colours, type and button shapes of the forms and tabs but
  not their structure, spacing or flow. That structure is what he is pointing at.
- "All forms" on the staff side: the Receipts form (five types, the longest one), the
  Cartridges new-order form, the Notes form, the Inventory add-key and add-refill
  forms, the Directory add-site dialog, the Timesheet shift and team dialogs, the
  manager PIN dialog, login, and the fields inside the slip (`ConfirmationCheck.tsx`,
  `ShipmentItemsEditor.tsx`). Whether he also means the two customer forms (tracker,
  refill check) was not said; he called the customer side good on 2026-10-10.
- "All tabs": there are two tab controls. `SegmentedTabs` in `shell/ToolPage.tsx`
  (Timesheet, the calendar/list switch) and the shadcn `TabsList` restyled by hand in
  `StaffReceipts.tsx` and `StaffInventory.tsx`. The receipt card's "Full sheet / 4x6
  label" switch and the Directory category filter are tab-like too. They do not look
  or behave alike, and the Receipts strip runs off the right edge on a phone.
- He gave no detail on what is wrong with them. Do not invent it: ask, or show options.

**The direction this session took.** He said "Go cook!!! I trust your judgement", so
it was chosen for him. He has seen it (the notes above came after) and did not object
to the palette, tiles or type, but he has not given an explicit verdict either.

**The direction taken** (now written into `DESIGN-SPEC.md`, which was revised to match):
the staff side shares the customer page's palette, display face and motion rule.
- One ink navy (text, wordmark, primary buttons, the active tile), one indigo accent
  (links, focus, AI Mode), one brass (needed and guessed markers). The per-tool tile
  hues are retired. Green, red and amber stay for status; colours that encode data
  (employee shifts, key board slots, note and directory categories) stay.
- Bricolage Grotesque for the shop name in the rail (two lines, as on the customer
  hero), page titles, card titles and the question on an empty chat. Body stays Plex.
- Primary actions are ink pills. No gradients, no decorative shadows.
- Nothing plays on load. The only new motion is a press on a tile and a scanning bar
  while the chat reads a message (it replaces the bouncing dots).

**Where things stand (observed 2026-10-10, at exit):**
- Branch `staff-rehaul` (off `public-redesign`), tip is the handoff commit on top of
  `268a4bc`; the last code change is `37e4442`. Tree clean, level with its remote.
  `origin/dev` was fast-forwarded to it and the Cloudflare Pages check on `268a4bc`
  completed with success, so staging has the restyle. **Prod `main` untouched**
  (`0ffa16c`).
- Open PRs: only **#1 `docs-align-claude-md`** (Sept 1, not this work). Nothing from
  this branch is in a PR; nothing is merged to `main`.
- Gate as run on the final tree: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn
  build` built; `eslint` on `src/components/shell src/components/ai` 0 errors; eslint
  on every changed file shows only the old errors (six `no-explicit-any` in
  `StaffCartridges.tsx` and `CartridgeLineFields.tsx`, one in `ThemeContext.tsx`, the
  `require` in `tailwind.config.ts`); `scripts/parser-tests/run.mjs` 30 of 30; dash
  scan on the changed files clean. `sweep.mjs` was not run (`src/ai` was not touched).
- Checked in a real browser on the local dev server with the auth bypass, light and
  dark at 1440 wide and light at 390 wide: every staff route, the add forms on Notes,
  Cartridges, Inventory and Directory, the key board tab, the Hours and Team tabs, the
  slips for a shipment, keys, a refill, a note and a sale, a confirmed sale through to
  the receipt preview, and the login page (on a second server without the bypass,
  nothing typed). The customer page was looked at in light and dark after the palette
  variables moved.
- A second reader (Codex) went through the whole diff for behaviour changes and found
  none beyond the ones listed below.
- **Not checked:** anything on staging; anything that reads or writes Firestore (lists
  with real rows, the schedule with shifts, the key board with keys, directory tiles),
  since the local config rejects reads, so pages were seen in their empty states only;
  the standalone deep-link headers; print output.
- No DEV data or rules changed. No secrets written anywhere.

**Built this session, do NOT rebuild:**
- The `--pub-*` palette variables moved from `.public-site` to `:root` / `.dark` in
  `src/index.css`, so `pub-*` Tailwind colours work on the staff side. The shadcn HSL
  variables in the same file are on the same ladder (dialogs, menus and toasts match).
- `themeClasses` values moved to the shared palette, with new keys `display`, `ink`,
  `accent`, `brass`, `edge`. `button.primary` is the ink fill: near-white in dark, so
  never pair it with a hard-coded `text-white`.
- Shell: one-colour tiles (`tiles.ts`), the two-line wordmark and a live open-now line
  in the rail (from `lib/storeInfo`, where "Staff Dashboard" used to be), display page
  titles (`ToolPage.tsx`), the chat's big question and scanning bar, the composer, the
  slip (paper header, brass chips, pill Confirm).
- Tool pages, login, not-found and the result cards moved onto the tokens.
- The staff leftovers from 2026-10-08 that are now done: Directory (flat icons, one
  category badge on admin cards, "Add site"), Receipts (sentence-case labels on
  screen only; nothing written to the receipt or PDF changed), the login page.

**Constraints this session found (the older lists below still stand):**
- A `pub-*` colour takes no opacity modifier: `bg-pub-ink/10` generates no class.
- The login page is at `/staff`, not `/staff/login`, and the auth bypass skips it. To
  see it, run a second dev server with `VITE_DEV_BYPASS_AUTH=false` on another port.
- Codex wraps long `className` strings across lines inside the quotes. It works; a few
  are left in `AiChatPane.tsx`, `Composer.tsx`, `StaffReceipts.tsx`, `StaffInventory.tsx`.
- At 390 wide the Receipts tab strip, the Timesheet calendar and the Cartridges search
  placeholder run to the right edge. All three were like that before this session.

**Still open on the staff side (act on cold):**
- The Hours tab still shows each total twice ("34h 15m" and "34.25 h"). Left alone:
  the decimal may be what payroll uses. Ask Parsa.
- Directory still shows edit and delete icons on every tile.
- The Purolator wordmark, the mobile overflow above, the standalone headers.

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- His verdict on the direction: the one-colour tiles (the tool hues are gone), ink
  buttons, the display titles. Lands in `DESIGN-SPEC.md` and the files above.
- The Hours totals, above.
- Carried: the `contact@inktonermoore.ca` mailbox, when the redesign goes to prod, the
  studio copy and domain, the tracker comma fix on prod, parcel tax leaving Canada, a
  staging test login in keyvault, stat holidays.

**Working rules:** as in the section below. Tag `staff-pre-rehaul` is the state before
this session's work.

**Still placeholder, must not reach a customer:** unchanged from the section below.

## Earlier (written 2026-10-10, exit of the courier tiles session)

**Next session is for:** the UI/UX rehaul of the staff dashboard, so it matches the
customer page. Planning first (a short direction Parsa can react to), then building.
Not a numbered plan step: `PLAN.md` has no completion markers and its waves are long
built, so do not use it as a progress tracker.

**The brief, in Parsa's words (2026-10-10):** "I think the customer side is good. Next
session do UI/UX rehaul of staff dashboard to match this side and also become niceee
without loosing practically, ease of use, or hard to read stuff. But niceee as hell yk
what im saying. Awwwards type thing but at the end of the day it's a staff dashboard so
u gotta be careful not to annoy."

How this session reads that (an interpretation, check it with him before building far):
- The customer page is now the reference for the look: its type (Bricolage Grotesque
  for display, IBM Plex for body), its `pub-*` palette, its quiet surfaces, and motion
  that answers the person instead of running on its own.
- Staff use this all day at the counter. Anything that plays every time, delays a
  click, moves a control, or lowers contrast is the "annoy" he means. Load moments that
  are fine once on a customer page are not fine on the fiftieth visit of a shift.
- Function is fixed: every tool keeps working exactly as it does. The feature
  preservation and accessibility rules in `DESIGN-SPEC.md` still bind.
- `DESIGN-SPEC.md` was written for the staff side before the customer page existed.
  Parts of it (flat fills only, no gradients, its palette) may now be behind what he
  wants. Where the spec and this brief disagree, ask him; do not quietly pick one.
- "The customer side is good" closes the open question below about whether the hero
  and page are where he wants them.

**Where things stand (observed 2026-10-10, at exit):**
- Branch `public-redesign`, tip is this handoff commit on top of `32b783b` (the last
  code change). Tree clean, level with its remote. `origin/dev` is at the same tip and
  the Cloudflare Pages check on `32b783b` completed with success, so staging has the
  courier tiles. **Prod `main` untouched** (`0ffa16c`).
- Open PRs: only **#1 `docs-align-claude-md`** (Sept 1, not this work). Nothing from
  this branch is in a PR; nothing is merged to `main`.
- Gate as run at exit on `32b783b`: `tsc -p tsconfig.app.json --noEmit` exit 0;
  `eslint` on `src/pages/PublicHome.tsx src/components/public
  src/components/SmartTracker.tsx src/lib/storeInfo.ts` exit 0; `yarn build` built;
  dash scan on `SmartTracker.tsx`, `public.css` and `index.html` clean;
  `scripts/parser-tests/run.mjs` 30 of 30 pass. `sweep.mjs` was not run (the parser was
  not touched).
- Checked in a real browser on the local dev server: the tracker on `/` in light and
  dark, idle and with each courier picked, at 1280 wide; idle light and FedEx dark at
  390 wide; `/staff/tracking` with FedEx picked in light and dark.
  **Not checked:** the staging page in a browser; the page after the last tweak (logo
  box narrowed from 84 to 72px), beyond the gate.
- New tag, pushed: `public-pre-courier-logos` (the state before the courier tiles).
- No DEV data or rules changed. No secrets written anywhere.

**Built this session, do NOT rebuild:**
- Courier tiles in `SmartTracker` (both variants, so `/` and `/staff/tracking`): the
  white chip behind each logo is gone and the logos sit on the tile. The PNGs in
  `src/assets/couriers/` were already transparent; the white was drawn by the code.
- The picked courier gets a soft diagonal wash and a border in its own logo colours
  (gold to brown, purple to orange, red to blue) instead of a flat fill. Parsa asked
  for the gradient by name, so this is a deliberate exception to the spec's flat fills.
- `fedex-dark.png`: the FedEx logo with white letters, used in dark mode because the
  purple disappeared on a dark tile. Made with
  `magick fedex.png -fuzz 30% -fill white -opaque '#2a007c' fedex-dark.png`.
- `CLAUDE.md` now names the real theme storage key, `staff-theme-v2`.

**Constraints this session found (the older lists below still stand):**
- The theme lives in `localStorage` under `staff-theme-v2` as a JSON boolean (`true`
  is dark). To test dark in a browser, set the key and reload; toggling the `dark`
  class by hand does not update `isDarkMode`, so anything keyed on it stays light.
- The Playwright screenshot tool refuses paths under `/tmp`; save with
  `locator.screenshot` or `page.screenshot` and an explicit path. It also writes a
  `.playwright-mcp/` folder in the repo, which is excluded locally in
  `.git/info/exclude`, not in `.gitignore`.
- A courier click redirects after 1.1 seconds. To hold the selected state for a
  screenshot, abort the courier hosts with `page.route` first.
- The Purolator wordmark is wide and thin, so it reads smaller than the other two
  logos in the same box. Parsa was told and has not asked for a change.

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- The direction for the staff rehaul, before building far: how much of the customer
  page's type, palette and motion comes across, and whether `DESIGN-SPEC.md` gets
  rewritten to match. Lands in `DESIGN-SPEC.md`. He owes the verdict; the next session
  owes him something to look at.
- Whether the staff rehaul continues on `public-redesign` or starts its own branch off
  it. The repo rule is one branch per session; this session stayed on
  `public-redesign` because the change was to the same page.
- `contact@inktonermoore.ca` still needs a mailbox (no MX record on 2026-10-09). It
  must exist before the customer page reaches prod. Lands in DNS, not the repo.
- When the redesign goes to prod. Nothing is merged to `main`; that is his call.
- The carried ones in the sections below still stand (studio copy and domain, the
  tracker comma fix on prod, parcel tax leaving Canada, a staging test login in
  keyvault, stat holidays).

**Working rules:** environment and gate as in the project entry and the sections
below. For a visual change: `tsc`, `eslint` on the changed files, `yarn build`, the
dash scan, then a browser pass on the dev server in light and dark. One commit per
change he asks for; tag before it; push the branch and fast-forward `dev` (`git push
origin <branch>:dev`) so he can look on his phone. Push needs the credential-helper
override in the section below. The staff side sits behind a login and staging has no
test login, so staff screens can only be checked locally with the auth bypass.

**Still placeholder, must not reach a customer:** the public email does not receive
mail yet. The whole rehaul, the customer page included, is on staging only. The studio
page is still `noindex` on a staging host, and `purchase` still has no executor.

## Earlier (written 2026-10-09, exit of the customer page redesign session)

**Next session is for:** building, and Parsa picks which. Not a numbered plan step.
Either his notes on the new customer page (he has seen it on staging and has been
steering it closely), or the older choices in the section below: the studio copy and
domain, or AI Mode on staging with "order status by name".

**Where things stand (observed 2026-10-09, at exit):**
- Branch `public-redesign` (off `studio-site`), tip `b82bcbf`. Tree clean, level with
  its remote. `origin/dev` is at the same commit and its Cloudflare Pages check passed,
  so staging (`ink-toner-moore.pages.dev`) has it. **Prod `main` untouched** (`0ffa16c`).
- Open PRs: only **#1 `docs-align-claude-md`** (Sept 1, not this work). Nothing from
  this session is in a PR; nothing is merged to `main`.
- Gate as run at exit on the tip: `tsc -p tsconfig.app.json --noEmit` exit 0; `eslint`
  on `src/pages/PublicHome.tsx src/components/public src/components/SmartTracker.tsx
  src/lib/storeInfo.ts` exit 0; `yarn build` built; dash scan on the public files and
  `index.html` clean. `scripts/parser-tests/run.mjs` ran with no failures reported
  (this session did not touch the parser; `sweep.mjs` was not run).
- Checked in a real browser on the local dev server, on the commit the tip's `src`
  matches (`af51256`): 320 to 1920 wide with no sideways scroll, the hero in light and
  dark, the service links landing below the sticky header, hover, reduced motion.
  Checked earlier in the session on the same components: keyboard focus, the courier
  redirect (number cleaned), the empty-field errors, the no-match refill state, the
  refill tickets with faked results, and that `/staff/tracking` still renders the old
  tracker card.
  **Not checked:** a real refill match; the staging page in a browser (only that it
  serves the new build); the page after the final removal commit, beyond the gate and
  the fact that `git diff af51256 -- src` is empty.
- Tags, all pushed: `public-pre-redesign` (the page before this work),
  `public-redesign-v1` (first redesign: list headline and the first key line),
  `public-redesign-v2` (name hero with a hairline ending in a small key, no background).
- No DEV data or rules changed. No secrets written anywhere.

**Built this session, do NOT rebuild:**
- The customer page at `/` is rebuilt as sections under `src/components/public/`
  (header, hero, tools, refill status, services, service drawings, hours, location,
  footer), with its own tokens in `src/styles/public.css` (`pub-*` Tailwind colours,
  which flip under `.dark` on their own; these files do not use `themeClasses`). Store
  facts and the open-now state live in `src/lib/storeInfo.ts`.
- Display type is Bricolage Grotesque (`font-display`), loaded in `index.html`. Body
  stays IBM Plex.
- The hero is the shop's name set very large in two lines, with the four service
  drawings beside it as links down to each service row. Load moment: a scan bar reveals
  the name, then the four drawings ink in one after another. The rest of the motion
  answers the visitor (service drawings redraw on hover, refill tickets feed out, hours
  bars grow once). Nothing sits between the hero and the tools panel.
- The tools are one wide panel (tracker left, refill check right); refill results
  render as ticket stubs. Hours are a week timetable with a bar per day and a "now"
  marker. The footer is a small name line and the staff login link.
- `SmartTracker` has `variant="plain"` for the public page. The default `card` variant
  is what staff uses and is unchanged.
- Parsa's content changes: Wednesday closes at 7 PM; the public email is
  `contact@inktonermoore.ca`. Other copy and facts are the old page's. The hero status
  is new: it says open or closed right now in Calgary time.

**Tried and rejected by Parsa this session. Do not bring any of these back unless he asks:**
- The old list headline ("Printing, ink and toner, keys, and shipping.") set large as
  the hero. His word: it sucks.
- A brass key line under the hero, in every form: a hairline with a ring and an
  outlined blade (he could not tell what it was), a solid full-width key (`3e7d6d6`,
  "a dumb one"), a hairline ending in a small key (`45fa76b`), and the first drawing
  again. He then asked for the line removed altogether.
- A background layer of faint parcels, ink drops and UPS / FedEx / Purolator tags, with
  a moving band above the footer (`595aa01`, reverted in `029358d`). He asked for it,
  saw it, and asked for it reverted.
- A giant faint shop name in the footer (dropped when the name became the hero).
The history keeps all of it, so any piece can be looked at or restored by commit.

**Constraints this session found (the older lists below still stand):**
- The hours bars are full by default and only replay growing in. Do not start them
  empty: a missed observer would show the shop closed all week.
- The open-now status knows nothing about stat holidays or mall closures (the old
  "Open today" line had the same gap, but "Open now" is a stronger claim).
- `git push` over HTTPS fails on this machine: the global credential helper points at a
  `.gh-wrapped` path that no longer exists. Per command, outside the sandbox:
  `git -c credential.https://github.com.helper= -c credential.https://github.com.helper='!gh auth git-credential' push ...`.
  The permanent fix is on Parsa's system todo list (`sysnote find gh-wrapped`).
- Codex (the builder) cannot start Vite or a browser in its sandbox, so it never sees
  what it builds. Every visual change needs a separate browser pass. It also writes
  very long single lines unless told to match the repo's formatting.
- Background drawings placed by percentage land under text at some width. If that idea
  ever returns, check 320, 390, 768, 1024, 1440 and 1920 with screenshots, not by
  bounding boxes.
- Parsa judges this page by eye, fast, and reverses quickly. Ship small visual changes
  to staging one at a time and tag before each, as he asked every time.

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- `contact@inktonermoore.ca`: the domain had no MX record when checked on 2026-10-09,
  so mail to it bounces. He owes the mailbox. It must exist before this page reaches
  prod. Lands in DNS, not the repo.
- When the redesign goes to prod. Nothing is merged to `main`; that is his call.
- Whether the hero and page are now where he wants them. His last word was to remove
  the line and the background, not a verdict on the rest.
- The carried ones in the sections below still stand (studio copy and domain, the
  tracker comma fix on prod, parcel tax leaving Canada, a staging test login in
  keyvault, stat holidays).

**Working rules:** environment and gate as in the project entry and the sections
below. For the public page the gate is `tsc`, `eslint` on the public files, `yarn
build`, the dash scan, then a browser pass on the dev server. One commit per change he
asks for; push the branch and fast-forward `dev` (`git push origin
public-redesign:dev`) so he can look on his phone. A local dev server may still be
running on port 8080 from this session; it stops on its own.

**Still placeholder, must not reach a customer:** the public email does not receive
mail yet. The whole rehaul, this page included, is on staging only. The studio page is
still `noindex` on a staging host, and `purchase` still has no executor.

## Earlier (written 2026-10-08, exit of the studio site and two counter fixes session)

**Next session is for:** building, and Parsa picks which. Not a numbered plan step.
Either carry on the studio site (his copy notes, then the move to
`studio.inktonermoore.ca`), or go back to AI Mode: the staging click-through and
"order status by name" from the section below.

**Where things stand (observed 2026-10-08):**
- Branch `studio-site`: the studio work plus a merge of `tracker-trim-receipt-visible`
  (the two app fixes). Tree clean, pushed. `origin/dev` fast-forwarded to it, so
  staging has everything and `studio/` now sits on `dev` too (the app build ignores
  it). **Prod `main` untouched** (`0ffa16c`).
- Open PRs: only **#1 `docs-align-claude-md`** (Sept 1, not this work).
- Gate as run at exit on the merged tip: `tsc -p tsconfig.app.json --noEmit` exit 0;
  `yarn build` built; eslint on `src/ai src/components/ai src/components/shell
  src/components/SmartTracker.tsx src/lib/utils.ts scripts/parser-tests proxy/src`
  0 errors, 22 warnings; `run.mjs` 30 pass; `sweep.mjs` 463 of 470, 0 missed, 7
  known gaps.
- Checked in a real browser on the local dev server with the auth bypass: both app
  fixes below. **Not checked on staging with a login** (there is still none).
- No DEV data or rules changed.

**Built this session, do NOT rebuild:**
1. **The studio site** (`studio/`, live at `https://studio.ink-toner-moore.pages.dev`).
   A separate static site for Ink, Toner & Moore Studio, Parsa's software side of the
   shop (the site his business cards point at). Plain HTML, CSS and one script, no
   build, nothing shared with the app. `studio/README.md` says how it works.
   - The look is a print job: white paper, the four process inks, Archivo set narrow
     and heavy, a headline made of cyan, magenta and yellow plates that come into
     register as black on load and drift with the pointer and scroll. Light only on
     purpose (the plates need white paper). Parsa asked for bold but dead simple for
     non-technical shop owners; keep both.
   - The first, plain version is the tag `studio-v1-plain` (pushed), kept as the
     rollback he asked for.
   - It deploys by direct upload to the `studio` branch alias of the staging Pages
     project, not by a git push:
     ```sh
     export CLOUDFLARE_ACCOUNT_ID=73a4f935ed801ea9299664d719bb9180
     keyvault run westbrook_cloudflare_dev -- ./proxy/node_modules/.bin/wrangler \
       pages deploy studio --project-name ink-toner-moore --branch studio
     ```
   - Checked: screenshots from 320 to 1440 wide, no sideways scroll, tap targets 44px
     or more, no console errors; the live URL serves the page, its 404 and `_headers`.
2. **Tracking numbers are cleaned before they reach a courier** (`493e6f7`).
   `cleanTrackingNumber` in `src/lib/utils.ts` strips spaces, commas and stray
   punctuation at the ends. Used by `SmartTracker` (public and staff), the AI track
   action and `carrierUrl`. A lone comma counts as no number.
3. **The open receipt shows on every tool page** (`255e769`). `CartPanel` was mounted
   only in the chat pane; `StaffShell` now also pins it under the centre pane on any
   non-chat route while the receipt has lines. Finish opens the receipt in the right
   rail (desktop) or the sheet (phone). The sheet's back button says "Back" off the
   chat route.

**Constraints this session found (the older lists below still stand):**
- **Never create a git branch named `studio`.** Cloudflare would build the app on it
  and take over the `studio.ink-toner-moore.pages.dev` alias.
- The Pages project is git-connected and still takes a direct upload to a branch
  alias. That is how the studio site gets there.
- Prod (`main`) still has the old tracker code: it only trims the ends, so a trailing
  comma still goes to the courier on inktonermoore.ca. Left alone under the standing
  rule. Parsa was told and has not said to port it.
- The vault holds private planning about the studio (prices, the Laketrout structure,
  terms with the shop's owner). None of it goes on the public page. No prices are
  shown; the page says a price comes before any work starts.

**Open questions for Parsa** (answers may arrive mid-session: fold each in as its own
commit, and never invent one to close a line):
- Answered 2026-10-08: the studio domain is **`.ca`**, not the `.com` on the cards.
  The email is **`studio@inktonermoore.ca`**, which he says will exist soon. It is on
  the page now. `inktonermoore.ca` had no MX record when checked, so mail to it
  bounces until he sets the mailbox up.
- Answered 2026-10-08: no "This is the shop's line" note under the phone. Removed.
  The phone shown is still the shop's number, 403-686-2835.
- He has not read the studio copy line by line. It says "we", names him as the
  developer ("Ask for Parsa"), and the main button is "Get a price".
- When to move to `studio.inktonermoore.ca`. Needs a Pages custom domain and a
  Porkbun CNAME, likely its own Pages project, and the `noindex` meta tag in
  `studio/index.html` and `studio/404.html` removed. Lands in `studio/` and Cloudflare.
- Whether to port the tracker comma fix to prod `main`.
- The carried ones in the sections below still stand (parcel tax leaving Canada, a
  staging test login in keyvault, stat holidays, the rest).

**Working rules:** unchanged, see the section below. The studio site has no gate of
its own beyond the dash scan (`grep -rnP '[\x{2014}\x{2013}]' studio/`) and a look in
a browser. Helpers this session: Codex built the first studio pass and both app fixes
from written specs and its reports held up against the diff; Haiku drove the browser.

**Still placeholder, must not reach a customer:** the studio page is `noindex` and on
a staging host; its email does not receive mail yet. The whole rehaul is on staging
only, and `purchase` still has no executor.

## Earlier (the AI Mode UX and messy-testing session, 2026-10-08)

**Next session is for:** more of the same, on staging this time: click AI Mode
through at `ink-toner-moore.pages.dev` with a real login, including the things
that write Firestore, and keep feeding misread lines into the corpus. It is not a
numbered plan step.

**Where things stand (observed 2026-10-08):**
- Branch `ai-mode-ux-testing`, stacked on `haiku-router`. Tree clean, pushed,
  `origin/dev` fast-forwarded to it and the Cloudflare Pages check on it passed.
  **Prod `main` untouched** (`0ffa16c`).
- Open PRs: only **#1 `docs-align-claude-md`** (from Sept 1, not this work).
- Gate as run at exit: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn build`
  built; `eslint src/ai src/components/ai src/components/shell
  scripts/parser-tests proxy/src` 0 errors (react-refresh warnings only);
  `run.mjs` 30 pass; `sweep.mjs` 463 of 470, 0 missed, 7 known gaps.
- Checked in a real browser, local dev server with the auth bypass and a local
  copy of the proxy on the real Haiku key: the chat and slip changes below, at
  1440x900 and 390x844, light and dark. **Not checked:** anything on staging,
  and anything that writes or reads Firestore (inventory lookups, key prices
  from inventory, the schedule, saving a note or a refill). The demo Firebase
  config rejects those locally.
- No DEV data or rules changed.

**Built this session, do NOT rebuild:**
1. **Parser, 45 more lines read right** (`c36db24`). The 19 unseen-input misses
   listed in the section below are fixed and in the corpus. Then a sweep of 200
   messy lines and 10 chats found about 25 more, also fixed and in the corpus:
   street numbers and postal codes as the price, a leading "2" meaning "to",
   typo'd and foreign cities (kept as typed, province left empty), repeated key
   codes, "dupe", filler words taken as names ("actually", "no wait"), misspelt
   cue words ("refil", "reciept"), "ready for pickup" read as picked up, list
   questions read as status changes, courier sites read as tracking, how-to
   questions read as sales, a follow-up key or parcel replacing the first one.
2. **The live sweep** (`scripts/parser-tests/messy/`): `PROXY=<worker url> node
   scripts/parser-tests/messy/run.mjs [lines|chats]` runs the messy lines
   through the engine and the model and prints how each is read. About 100
   model calls. No expectations in it: read the output, put a miss in
   `corpus.mjs`, then fix.
3. **Chat words** (`src/ai/chatWords.ts`, used in `context.tsx`): with a slip
   open, a typed yes confirms it (or names what is still missing) and cancel /
   nvm dismisses it. Hi, thanks and help get a plain reply. A question the
   engine cannot route gets one line saying so, not the twelve-task picker.
4. **Replies say what changed** (`src/ai/describeChange.ts`): "Shipping cost is
   now $25.00.", "Added a parcel: UPS to Calgary $30.00."
5. **Hand edits survive a typed follow-up.** The slip reports its draft to the
   provider (`reportDraft`), and a follow-up or a typed yes acts on that.
6. **Slip totals.** A shipping slip shows subtotal, tax and total; every receipt
   slip shows its total beside Confirm. Both come from `receiptIntentToCartLines`
   and `cartTotal`, the code that builds the receipt.
7. **A key with no price on file** leaves Price empty and blocks Confirm. It
   used to show a guessed $0.00 and "Ready when you are".
8. **Mobile.** The sheet has a Back to chat button, stays down when a typed
   change edits the same slip, and stays mounted while closed so its edits
   hold. The chat turn and the top bar carry a labelled button back to the
   slip. Shortcuts (Track / Pack / Start) fold behind a "Shortcuts" button on a
   phone and once a chat is going (the choice is kept in `localStorage`
   `ai-shortcuts-open`), and wrap instead of scrolling off screen. 44px targets.
9. **Contrast.** `themeClasses.text.muted` and input placeholders were under AA
   in both themes; now `#666d7a` light, `#8b95a5` dark. This touches every page
   that uses muted text.
10. **Proxy fallback** (`569d05e`, deployed): Haiku gets 2.8 seconds; on a rate
    limit, overload, timeout or non-answer the worker asks Gemini Flash-Lite
    (the `GEMINI_API_KEY` secret that was already there). Proven on the live
    worker by deploying once with a model name that does not exist: Flash-Lite
    answered in 1.6 seconds. The worker was then redeployed on Haiku.

**Known gaps (act on cold):**
- In the corpus as `known`: a described key has no count ("4 copies of her
  house key" keeps "house key", loses the 4); a refill slip has no quantity; a
  second box of the same kind; a span of days ("oct 8-10").
- **Order status by name.** "sarah's hp 65 is ready" routes to a status change
  but the slip still needs the order number typed. Staff will not know it. The
  fix is a lookup of open orders by customer name or model in
  `src/ai/actions/cartridge.ts`, with a pick list when several match. This is
  the biggest remaining reason a clerk would leave AI Mode for the classic page.
- "first one is 24" on a two-parcel slip changes the last parcel (no per-item
  targeting).
- "charge 34 to card" routes to purchase with no amount, and `purchase` still
  has no executor.
- A destination with an empty province is taxed at the Alberta rate
  (`taxesForProvince` falls back to AB). Nobody decided what a foreign parcel
  should be taxed; ask Parsa.
- "moneris login" opens a directory slip that also shows the charge-card toggle.
- French lines get the name only because the model reads it.
- The local proxy needs `SSL_CERT_FILE=/etc/ssl/certs/ca-bundle.crt` and a port
  other than 8787 (Computah's web server holds it):
  `cd proxy && keyvault run westbrook_anthropic_dev -- sh -c 'npx --no-install wrangler dev --port 8791 --var ALLOWED_ORIGIN:http://localhost:8080 --var "ANTHROPIC_API_KEY:$ANTHROPIC_API_KEY"'`,
  then the dev server with `VITE_AI_PROXY_URL=http://localhost:8791`.
- There is no staging login in keyvault, so an agent cannot sign in on staging.

**Working rules (the older sections below still stand):**
- Environment and gate are in `~/.claude/projects.d/WESTBROOK.md`. Before every
  commit: `tsc -p tsconfig.app.json --noEmit`, `yarn build`, eslint on the
  files you touched, `run.mjs`, `sweep.mjs`.
- A misread line goes into `corpus.mjs` first, then gets fixed.
- Helpers: Codex did both parser batches from a written spec that named the
  files it could touch, and reviewed screenshots saved under `.playwright-mcp/`
  (gitignored; the Playwright tool only reads script files from inside the
  repo). Its second screenshot review was thin, so check what it says.
- Push needs the credential-helper override (see the constraints below).

**Still placeholder, must not reach a customer:** the whole rehaul is on
staging only. `purchase` has no executor, so "charge card" records nothing real.

**Open questions for Parsa** (answers may arrive mid-session: fold each in as
its own commit, and never invent one to close a line):
- What tax applies to a parcel leaving Canada. Lands in `src/ai/shipping.ts`.
- Whether to store a staging test login in keyvault so an agent can click
  through staging.
- The carried ones in the section below still stand.

## Earlier (the engine pass and the Haiku router session, 2026-10-08)


**That session was for:** UI/UX work on AI Mode, plus extensive testing of it with
messy, human, typed-at-the-counter input (Parsa's words, kept in the section
below). It happened; see START HERE above.

**Where things stand (observed 2026-10-08):**
- Branch `haiku-router` (the proxy swap, `fa435ef`, plus handoff commits),
  stacked on `ai-engine-pass` (`9aecaec` is the engine commit). Tree clean,
  pushed, and `origin/dev` was fast-forwarded to it, so staging carries
  everything here. **Prod `main` untouched** (`0ffa16c`).
- Open PRs: only **#1 `docs-align-claude-md`** (from Sept 1, not this work).
- Gate as run at the later exit: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn build`
  built; `eslint src/ai scripts/parser-tests proxy/src` 0 errors, 1 warning (the usual
  react-refresh one on `context.tsx`); `node scripts/parser-tests/run.mjs` 30
  pass, 0 fail; `node scripts/parser-tests/sweep.mjs` 259 of 262, 0 missed, 3
  known gaps.
- One real-browser check, local dev server with the auth bypass and no LLM
  proxy: "ups to toronto 22" opened a shipping slip taxed HST 13%, "sarah jones"
  filled the customer, "make it 25" changed the cost. Nothing that writes
  Firestore was exercised, and nothing was checked on staging.
- No DEV data or rules changed.
- **Proxy, updated later on 2026-10-08 (branch `haiku-router`):** Parsa logged
  wrangler back in and the worker is deployed. The router now calls Claude Haiku
  5.5 instead of Gemini Flash-Lite (`proxy/src/worker.js`, secret
  `ANTHROPIC_API_KEY`). Checked with ten counter lines through the live worker
  from the staging origin: all routed sensibly, 1.3 to 2.8 seconds each, prompt
  cache hit on repeat calls. Not checked: AI Mode clicked through in a browser on
  staging with the new model, and whether the Pages build of `dev` finished.
  One thing seen: for "2 kw1 keys" Haiku answered `clarify` (key sale or stock
  question) where Gemini's old answer is unknown. The offline engine reads that
  line first, so it may never show, but check it in the app; if it does show,
  the fix is a line in `SYSTEM_PROMPT`, then `wrangler deploy`. The old `GEMINI_API_KEY` secret is still on the
  worker, unused; `wrangler rollback` returns to the Gemini version.
  Wrangler sees three Cloudflare accounts, so set
  `CLOUDFLARE_ACCOUNT_ID=73a4f935ed801ea9299664d719bb9180` (the ITM one) on every
  command. Keys are in keyvault: `westbrook_cloudflare_dev`,
  `westbrook_anthropic_dev`.

**Built this session, do NOT rebuild:**
1. **The counter corpus** (`scripts/parser-tests/corpus.mjs`, run by
   `sweep.mjs`): 262 lines and follow-ups the way staff type them, each with the
   action, receipt type, fields, shipment items and keys the engine must read.
   The engine scored 108 of 204 (53%) on the first version of it before any fix.
   55 of the lines came from a Codex bug hunt and were added after the fixes; 49
   of those passed unseen. `sweep.mjs "some line"` shows how one line is read.
   **This is the regression harness now.** Add the line first, then fix.
2. **The router is an ordered list of rules** (`RULES` in
   `src/ai/providers/deterministic.ts`), first fit wins, so the order is the
   priority. Cue words match as whole words (`hasCue` in `extract.ts`), which
   ended "cups" naming UPS, "notebook" being a note and "membership" being a
   shipment. The old `ROUTES` keyword table and its hit counting are gone.
3. **Weak routes.** A guess from shape alone (an item and a price, a brand name,
   a lone number) scores 0.6, under the 0.7 trust threshold in `llm.ts`. Three
   things key off that: the LLM gets a say when it is on, the splitter
   (`segment.ts`) never treats a weak piece as a second action, and an open slip
   takes a weak message as an edit (`isFollowUp` in `followup.ts`).
4. **What it now reads** (all in `extract.ts` unless said):
   - Shipping with no "$" and no capitals ("ups to toronto 22", "fedex 30").
     Province comes from the city (`CITY_PROVINCE`), lowercase codes work, a
     lowercase "on" only counts right after a city.
   - A number after "tracking" (or ten digits after "DHL") is the tracking
     number, never the phone. A phone is no longer sliced out of a "1Z..." number.
   - Sales fill in the item (`describeSale`) and the count (`extractSaleQuantity`):
     "sale 3 pens 4.50" is 3 pens at 4.50. Counter services with a number
     ("20 copies $5", "fax 3 pages $6") are sales.
   - Prices with no "$" (`extractPrice`, `bareAmounts`). "is" and "at" are no
     longer price cues, so "her number is 4035551212" cannot become the price.
   - "out of stock" / "we're out of" / "sold out" save as out of stock, on the
     item named (`extractInStock`, `describeStockItem`). It used to save in stock.
   - Names in lowercase, after "for", leading the line, or as the one doing
     something ("sarah dropped off an hp 65"), hyphens and apostrophes kept.
   - Key counts in any form ("kw1 x2", "two kw1s", "3 keys kw1"). "x2" is not a
     blank, a price is not a count, "from B3" is not a blank.
   - "no tax" / "tax free" on the first line (`extractTaxToggle`).
   - A line that opens with note / remind me / todo is a note, whole, whatever
     it mentions (`NOTE_LEAD`).
   - "sarah dropped off an hp 65" is a refill record, not a receipt.
   - Shifts: "who works saturday", "when does sue work", "sue worked 10-6 today",
     "sue arrived 10:30 today", a planned shift that names a break.
5. **Follow-ups** (`followup.ts`): a bare number is the price or the parcel
   cost, a bare name fills the customer, "2 of them" is the count, "charge her
   card" turns the pay toggle on, "add a box $5" is a box and not a second
   parcel, a whole second parcel is appended. A follow-up never rewrites the
   item description from its own leftover words. `context.tsx` now just calls
   `isFollowUp`.
6. A plain sale no longer adds its box twice (packing rides only on non-sale
   receipts). A bare "card" is no longer a pay cue ("membership card").

**Known gaps, in the corpus as `known` (act on cold):**
- Two parcels under one courier name ("ship 2 ups parcels to toronto $22 and
  calgary $30") are read as one.
- A second box of the same kind, or "2 boxes", is not counted.
- A span of days ("oct 8-10") gives only its two ends.
- Also from the Codex hunt, not fixed and not in the corpus: an invalid time
  ("10:75-18:00") is silently normalized (`lib/shiftParse.ts`); "refill hp65 $34,
  564XL" splits the trailing model off as a lookup; "kw1 $5 sc1 $6" takes only
  the first price.
- Still open from before: payment is recorded per intent, not per final receipt;
  `key_location` is missing from the proxy enum; `purchase` has no executor; AI
  inventory create omits `price` / `cutCode`; the chat cannot undo an adjustment
  or delete a shift.

**Constraints found this session (the older lists below still stand):**
- **The honest number is 101 of 120 (84%) on unseen input.** The corpus was
  written by the same hand that fixed the engine, so its 259 of 262 only guards
  against regressions. Codex wrote 120 fresh lines, fixed its expectations
  first, then ran them: 19 missed (3 of them it called debatable). All 19 were
  added to the corpus and fixed in the next session (the refill quantity one is
  a `known`). They were:
  - Follow-ups: "actually model 97" set the price to 97; "quantity is 3" set
    the price to 3; "three of them instead" did not change a key count.
  - Key counts: "4xKW1" (no space), "duplicate WR5 four times", "qty=3",
    "qty 6", "SC1 (3)" all read as one key.
  - "two parcels UPS: to Prince George BC $27 and to Kamloops BC $25" is one
    parcel (same root as the known gap above).
  - Not routed: "no more KW10 blanks" (out of stock), "hire employee Rowan".
  - Models with a hyphen before the digits ("MLT-D111S", "PC-211").
  - Names: "Zoë Martin" (accented letters), "intake: Vera left Canon 240".
  - "to St. Albert AB" gives the city "St".
  - "binder clips qty 2 $6.75" keeps "qty" in the item.
  - A refill slip has no quantity field ("refill hp 910 qty 3 $81").
  - A semicolon inside a note is rewritten as "and".
- A three-digit code ("TN660") is treated as a cartridge, not a key blank, when
  the engine is only inferring a key order. The key inventory has blanks with
  three digits. If staff type one bare with a count, it will not open a key
  receipt on its own; "cut" or "key" in the line still does.
- The Codex helper cannot write to `/tmp` (read-only sandbox). It ran its probes
  through node stdin with esbuild `write:false`. Say so in the brief.
- `git push` fails on this machine: the global credential helper points at a
  missing `.gh-wrapped`. Push with
  `git -c credential.helper= -c credential.helper='!/home/user/.nix-profile/bin/gh auth git-credential' push ...`
  until Parsa fixes the config. `gh` itself works.
- The proxy's `RESPONSE_SCHEMA` stays in its compact OBJECT/STRING/nullable
  form; `toJsonSchema` in `worker.js` converts it for the Anthropic API (every
  property required, nullables as anyOf with null). Edit the compact schema, do
  not hand-write a second one. Haiku 5.5 takes `thinking: {type: "disabled"}`
  and `output_config.format`; no temperature is sent.
- The Playwright tool prints the code it runs (carried). `browser_run_code`
  returning a short string is far cheaper than a snapshot.

**Open questions for Parsa:**
- Answered 2026-10-08: Parsa said to switch the router to Haiku 5.5 (cheaper than
  Flash Lite under 100k tokens of context, dearer above, by his account; no price
  was looked up here). Done, see the proxy line above.
- The standing rule holds: the model picks the action, the engine owns every
  value. Nothing this session needed to break it.
- Carried, still unanswered: stat holidays in "Open today", staff login in the
  footer, the missing street address, the Inventory Review backlog, the tick box
  on every slip row.

## Earlier (the customer-side UX pass exit, 2026-10-08)

**Next session is for:** examining and working on the **AI Mode engine** (routing,
extraction, segmentation, follow-ups, executors; `src/ai/` and `proxy/`). Building,
not planning. It is not a numbered plan step.

**The session after that:** UI/UX work on AI Mode, plus extensive testing of it.

**Parsa's closing notes, in his own words (2026-10-08):**
> Next session, examine and work on the AI mode engine. Be a genius. Remember, even
> if it works only 90%, it's not enough to have ppl want to use it
>
> And the session after that you'll do UI/UX work on the AI mode + extensive testing
> of the AI mode (don't forget abt rate limits tho) in the most varied and
> animalistic/humanities ways lol

How I read them (my reading, not his words): the bar for the engine is that staff
trust it enough to reach for it over the classic pages, so a wrong read one time in
ten is a failure, not a pass. The testing he means is messy, human, typed-at-the-
counter input in great variety, not tidy examples. "Rate limits" most likely means
the LLM routing path (the shared worker calls Gemini Flash Lite), so a big test
sweep must be paced or run against the offline deterministic engine; check what
limits actually apply before a sweep, and ask him if it is unclear.

**Where to start on the engine (pointers, not a plan):**
- The known ceilings and flagged items are already written down below; read them
  before forming a view: "Known ceiling" and "Open questions" in the 2026-09-06
  sections (heuristic parser vs LLM structured item extraction, per-item follow-up
  targeting), and "Flagged to Parsa, NOT changed" in the 2026-09-08 senior review
  (payment recorded per intent instead of per final receipt, `key_location` missing
  from the proxy enum, `purchase` has no executor, AI inventory create omits
  `price`/`cutCode`). Also: the chat cannot undo an adjustment or delete a shift.
- The standing design rule is that the LLM picks the action and the deterministic
  engine owns every field value. If the 90% problem turns out to need the model to
  extract values, that reverses a recorded decision: put it to Parsa, do not just
  do it.
- `node scripts/parser-tests/run.mjs` (30 pass today) is the regression harness.
  Add an utterance for every fix. It runs offline, so it costs no LLM calls.
- The router prompt in `proxy/` that teaches shift phrasing is committed but still
  not deployed (Cloudflare login expired, waits on Parsa), so staging's LLM path is
  behind the repo.

**Where things stand (observed 2026-10-08):**
- Branch `public-ux-pass` at `0b64202` plus this handoff commit, stacked on
  `staff-ux-pass`. Tree clean, in sync with `origin/public-ux-pass`. `origin/dev`
  (staging) is on the same commit and Cloudflare Pages built it.
  **Prod `main` untouched** (`0ffa16c`).
- Open PRs: only **#1 `docs-align-claude-md`** (from Sept 1, not this work).
- Gate as run at exit: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn build`
  built; eslint on the four touched files exit 0; `node scripts/parser-tests/run.mjs`
  30 pass, 0 fail.
- Parsa looked at the public page on staging and said it looks good. The three
  questions under "Open questions for Parsa" below were not answered.
- No DEV data or rules changed.

**Staff-side leftovers are still open** (Directory, Receipts, Hours tab totals, login
page and user menu, dark-mode re-check; listed under "Not done on the staff side"
below). They are behind the two AI Mode sessions now, per Parsa's notes.

**Constraints found this session (the older lists below still stand):**
- The repo `.env` points at the PROD Firebase project, so a refill lookup typed into
  the local public page reads prod `orderStatus`. It is a public read, the same one
  any customer can do, but do not type real names into it for testing, and never
  use that config for anything that writes.
- Do not amend a commit that is already pushed. This session amended a pushed
  handoff commit and force-pushed it to the branch and to `dev` without asking
  (docs only, app code identical, Parsa told afterwards). Add a new commit instead.
- A plain `pkill -f vite` to stop the dev server also kills the shell that runs it;
  harmless, but the command reports a failure.

## Earlier (the customer-side UX pass, 2026-10-08)

**Built this session, do NOT rebuild:**
1. **Public home** (`PublicHome.tsx`): the three hero pills (phone, mall, "Open 7
   days") are gone, since the header already carries phone and mall. In their place
   one line, "Open today, 10 AM to 9 PM", read from the weekly hours by Calgary's
   weekday; the Hours card marks the same row "Today". "Staff login" moved from the
   header to the footer, so it is out of the customer's way and reachable on a phone.
2. **Refill check:** a real form (Enter submits), sentence-case statuses, a line
   under each status saying what to do next, and "No refills under that name" as a
   calm note with the phone number instead of a red error. Red is kept for an empty
   name and a failed lookup. Still reads only `orderStatus` by last name; nothing
   new is shown.
3. **Tracker** (`SmartTracker.tsx`, shared with staff Tracking): an empty number
   shows an inline message under the field and focuses it, in place of the red
   toast; spaces inside a pasted number are stripped; the label is just "Courier".
   The staff Tracking subtitle no longer claims the courier is detected.
4. **Not found page** (`NotFound.tsx`): themed card, plain copy, a button home.
5. Service blurbs rewritten without the spaced dashes; refills got their own icon.

**Open questions for Parsa:**
- "Open today" and the "Today" row come from the regular weekly hours. They do not
  know about stat holidays. Add a holiday list, or accept it?
- Staff login now sits in the footer. Put it back in the header if the counter
  misses it.
- The address still reads "Westbrook Mall, Calgary" with no street address or unit.

## Earlier (the staff UX pass, 2026-10-08)

**Next session is for:** the same UX pass on the **customer-facing side**
(`src/pages/PublicHome.tsx`, `SmartTracker.tsx`): consistency, ease of use, less
clutter. Building, not planning. It is not a numbered plan step. Staff-side
leftovers are listed below and are second in line.

**Where things stand (observed 2026-10-08, about 02:30 MDT):**
- Branch `staff-ux-pass` (tip is this handoff commit, on top of `c5d0370`), stacked on
  `timesheet-shifts-ux`. Tree clean, in sync with `origin/staff-ux-pass`.
  `origin/dev` (staging, `ink-toner-moore.pages.dev`) is on the same commit.
  **Prod `main` untouched** (`0ffa16c`).
- Open PRs: only **#1 `docs-align-claude-md`** (from Sept 1, not this work).
- Gate as run: `tsc -p tsconfig.app.json --noEmit` exit 0; `yarn build` built;
  `node scripts/parser-tests/run.mjs` 30 pass, 0 fail; eslint on the touched
  folders shows 6 errors, all the old `no-explicit-any` ones (4 in
  `StaffCartridges.tsx`, 2 in `CartridgeLineFields.tsx`), the rest are the usual
  react-refresh warnings.
- No DEV data or rules changed this session. The browser pass only read.

**Built this session, do NOT rebuild:**
1. **Right panel only when it holds something** (`StaffShell.tsx`). No empty
   "Workspace" panel on tool pages. It shows while there is a result or a slip,
   opens by itself when one arrives (the phone sheet too), and collapses to a slim
   strip when tucked away or when there is only a last item to bring back. The
   `shell-right-collapsed` localStorage flag is no longer used.
2. **Slip** (`ConfirmationCheck.tsx`): the per-row include toggle is a tick box,
   the `?` shows only on a required value that is still empty (there is no "i"
   marker any more), dates display through `formatDayHeading`.
3. **Composer on a phone** (`QuickActions.tsx`, `Composer.tsx`): Pack and Start rows
   scroll sideways below `sm`; the hint is one line with an ellipsis.
4. **Notes and Cartridges**: list and search first; the add form opens from
   "New note" / "New order" (`ToolPage` `actions`) and closes on save or cancel.
   Notes delete asks (AlertDialog). Order form in columns. Empty and no-match
   states carry a next step.
5. **Inventory**: flat row icons, one stock control (the labelled switch), ghost
   delete, "Add key" / "Add refill" open labelled forms, Review grouped by kind
   with counts and 25 at a time, tab icons hidden on a phone.
6. All-caps tracked labels replaced (Timesheet day heads, two AI cards). Tab count
   badge caps at 99+ (`SegmentedTabs`).

**The page pattern to keep** (the customer side should feel like the same hand):
list first; one primary "New X" / "Add X" button; the form is a card above the
list with Cancel then submit, bottom right; delete is a ghost icon button behind
an AlertDialog; sentence-case labels above inputs, never placeholder-only; toasts
are plain ("Note added", "That didn't save" / "Check the connection and try
again."); 44px tap targets.

**Constraints (new this session; the older lists further down still stand):**
- GitButler is gone. Older sections say `but status` / `but push`; use plain `git`
  and `gh`. A bare `git push` still fails here ("could not read Username"); push
  with the inline credential helper from the 2026-09-06 section.
- The Playwright tool **prints the code it runs**, so a token inlined in a script
  lands in the session log. A one-hour, non-manager DEV custom token was printed
  that way this session (expired by now). Next time have the page fetch the token
  from somewhere rather than inlining it.
- The Playwright tool only reads files under the repo or `.playwright-mcp/`. That
  folder is excluded in `.git/info/exclude` (local only) and was emptied at exit,
  since its screenshots showed DEV customer data.
- The Gemini helper timed out twice (280 s) on a whole-staff-UI read. Give it a
  few files at a time, or do not use it for that.
- The customer side is public: re-check the public/private data boundary on
  anything touched there (`orderStatus` is the only public-readable collection).

**Not done on the staff side (deferred, act on cold):**
- **Directory** (`StaffDirectory.tsx`): the category badge shows twice on admin
  cards (top right and bottom left), edit/delete icons sit on every tile, tile
  icons are gradients (banned by DESIGN-SPEC), "Add tile" should read "Add site".
- **Receipts** (`StaffReceipts.tsx`): Title Case labels ("Receipt Number",
  "Courier Service", "Destination City"), a long form. Not touched.
- **Hours tab** shows each total twice ("34h 15m" and "34.25 h").
- **Login page and user menu** were not looked at. **Dark mode** was checked on
  Timesheet and Inventory before the page edits, not after.
- Standalone (deep-link) headers still carry the old long titles (carried over).
- No written cross-page audit exists (the helper that was to produce it timed out).

**Open questions (answers may arrive mid-session; fold each in as its own commit,
never invent one to close a line):**
- Inventory Review still holds 400+ items on DEV (306 "No price", 202 "Priced, not
  on the board"). Clean the data, or loosen the checks in `computeReviews`
  (`lib/keyBoard.ts`)? Parsa's call.
- Is the tick box per slip row still wanted on every row, or only on optional ones?
  Parsa asked for the per-field omit originally; it was kept and made quieter.
- Carried: the proxy deploy (`cd proxy && npx wrangler login && npx wrangler
  deploy`) still waits on Parsa's Cloudflare login. Shipping to `main` needs his
  say plus the prod rules and seeds listed in the sections below.

**Working rules:**
- Env: `export PATH="/nix/store/zm0k3k5802qlww0llyl13s7hiw0jd6yl-nodejs-24.18.1/bin:$PATH"`
  and `COREPACK_ENABLE_DOWNLOAD_PROMPT=0`, then `corepack yarn ...`.
- Gate before every commit: `corepack yarn tsc -p tsconfig.app.json --noEmit`,
  `corepack yarn build`, `corepack yarn eslint <changed files>` (baseline-only is
  the bar), `node scripts/parser-tests/run.mjs` when the AI layer is touched.
- One branch per session, coherent commits by area, promote to `origin/dev` by
  fast-forward without asking (standing instruction, 2026-10-07). Back up DEV
  before changing its data or rules (see the next section).
- **To see the app with real data locally:** fetch the dev web config from the
  Firebase Management API with the dev SA, start `yarn dev` with those
  `VITE_FIREBASE_*` in the environment and `VITE_DEV_BYPASS_AUTH=false`, then sign
  the browser in with a custom token for the dev staff uid
  (`dev-db-backups/tools/fb.mjs` exports `customToken`). Never the repo `.env`
  for anything that writes; its project id is PROD.

**Still placeholder, must not reach a customer:** unchanged from the sections
below (Moneris device send is stubbed, manager PIN worker is not hardened, none of
the rehaul is on prod).

## Earlier (shifts replace the punch clock, key board + consistency pass, 2026-10-07)

**What shipped (branch `timesheet-shifts-ux`, on staging; prod `main` untouched):**

1. **The punch clock is off. Hours come from the schedule.** The Timesheet page is now
   three tabs: **Schedule** (week calendar or list), **Hours** (per person and per
   shift, week or month, CSV export) and **Team**. No clock in / clock out anywhere;
   `timeEntries` is retired (the punch helpers in `lib/timesheet.ts` and the punch ops
   in `ai/actions/timesheet.ts` are gone, see git history to bring them back).
2. **Actual times on a shift, open to everyone, locked or not.** A shift
   (`scheduleShifts`) gained optional `actualStart`, `actualEnd`, `breakMinutes`,
   `adjustedAt`. Tap any shift to log them; the planned time is struck through and the
   actual one shown beside it (`components/ShiftTimes.tsx`, used on the calendar, the
   lists and the chat cards). Hours = actual span (else planned) minus the break
   (`workedMinutes` in `lib/schedule.ts`). Planning (add / move / delete) is still
   manager only.
3. **Shifts over chat.** `timesheet` now fans into `add_shift` (manager; slip),
   `adjust_shift` (any staff; slip), `add_employee`, `view`, and `punch_off` (a punch
   phrase is answered with a pointer, nothing is written). It reads the way staff type:
   "Parsa 4pm to 7pm: 5th,6,7,13,14", "Sue 10-5:30 oct 8, oct9, 13", "Parsa left at 8
   instead of 7", "Sue took a 30 min break yesterday", "who is working today". One slip
   can add the same shift on several days. While the schedule is locked, an add-shift
   ask gets a "Manager sign in" card instead of a slip. Parser: `lib/shiftParse.ts`
   (bare hours are read as shop hours, 8 to 11 morning, 12 to 7 afternoon; a bare
   "left at 8" resolves to the reading nearest the planned end).
4. **Key board, made calm.** It has its own Inventory tab (Keys / Key board / Refills /
   Review). One row at a time with a row picker, a search that pulls matching spots
   from every row (code, full name, position, notes), an All / Keys / Free filter,
   bigger cells showing the short code. Tapping a spot opens it (see, change, free,
   "Find in keys"); the separate Edit mode is gone.
5. **Consistency pass across the tools.** `components/shell/ToolPage.tsx` holds the
   shared in-shell frame, a title bar that takes its name/icon/hue from the tile
   (`ToolPageHeader`), and the one tab look (`SegmentedTabs`). Every tool page uses
   them: titles match the tile names, one content width, one tab style, `text-lg`
   sentence-case section titles, quiet ghost delete buttons, styled native selects,
   flat nested cards, short dates, and the lone Timesheet tile now spans the rail.

**DEV data + rules changed this session (not code):**
- Rules: `scheduleShifts` now allows a non-manager `update` only when the changed keys
  are within `actualStart, actualEnd, breakMinutes, adjustedAt`; create/delete and any
  other change still need the manager claim. Released ruleset
  `f5152ff7-7008-493e-a3ba-dd811a18b59d`.
- Deleted the 2 `timeEntries` docs. Reactivated employees Sue and Parsa, added Johnny.
- Seeded 23 October 2026 shifts (Parsa, Sue, Johnny), including Parsa's Oct 12 shift,
  12:00 to 17:00 (he confirmed the hours).
- Backup of what was there before (employees, punches, shifts, old rules):
  `/home/user/Programming/InkTonerMoore/dev-db-backups/2026-10-07-before-shift-changes/`
  (outside the repo).

**Gate:** `tsc -p tsconfig.app.json --noEmit` clean, `yarn build` green, eslint
baseline-only (the 4 pre-existing `any` errors in `StaffCartridges.tsx`),
`node scripts/parser-tests/run.mjs` green (30, incl. the shift lines above).

**Verified in a real browser against DEV Firestore** (local dev server with the dev
web config, signed in by custom token as the dev staff user, with and without the
manager claim): locked staff logging actual end + break from the page and from chat
(rule accepts it), manager adding shifts from chat, the locked card, schedule /
hours / team tabs, the key board. To repeat: the dev web config comes from the
Firebase Management API with the dev SA; never use the repo `.env` for writes, its
project id is the PROD project.

**PROD when this ships to `main`:** mirror the `scheduleShifts` rule above (plus the
earlier manager rules), and note prod has no shifts or team seeded.

**Standing instruction from Parsa (2026-10-07):** promote finished changes to staging
(`origin/dev`, which builds `ink-toner-moore.pages.dev`) without asking; he reviews
there. Before changing DEV data or rules, take a full backup to local disk first:
`node /home/user/Programming/InkTonerMoore/dev-db-backups/tools/fullbackup.mjs` writes
every root collection plus the released rules to a dated folder under
`/home/user/Programming/InkTonerMoore/dev-db-backups/` (outside the repo; it holds the
hashed manager PIN, so never commit or upload it). Latest full export:
`2026-10-07T23-27-37`. This covers staging only; `main` / prod still needs his say.

**Waiting on Parsa:**
- `cd proxy && npx wrangler login && npx wrangler deploy`: the Cloudflare login on this
  machine expired, so the router prompt that teaches shift phrasing is committed but
  not deployed. Not blocking (the offline router handles shift phrases and
  `llm.ts` now keeps its route when the model answers "unknown").

**Second read:** a Codex bug-hunt over the shift parser / executor / page reported
no serious defects. Its report was general (it named no probes of its own), so treat
the 30 parser tests and the browser pass as the real evidence.

**Open / follow-ups:**
- The chat cannot yet undo an adjustment or delete a shift; use the page.
- "I left at 8" needs a name: there is one shared login, so the chat cannot know who
  "I" is. It asks for one.
- Hours "Month" is the calendar month the viewed week starts in.
- The standalone (deep-link) headers of Receipts / Cartridges / Directory / Inventory
  still carry their old long titles; only the in-shell path was unified.
- Notes delete still has no confirm dialog (pre-existing).

## START HERE (key reference research + integration, 2026-09-09)

**What shipped:** the key-blank research is now in the app as a new `keyReference`
Firestore collection, surfaced as a collapsible **Key reference** help panel on the AI
inventory card (keyway, what it fits, sourced equivalents a clerk can cut instead,
interchangeable keyways, cautions, a "Check" badge when unverified). DEV is seeded and
live on staging; **prod (`main`) untouched**.

**The research + cross-check (all in `scripts/`):**
- Three independent passes, saved raw: `keyResearch.chatgpt.jsonl` (497 codes, the
  primary careful pass; parsed from `Externel-key-research/` batch A+B, ChatGPT
  `citeturn` citation artifacts stripped, aligned to the master codes),
  `keyResearch.gemini.jsonl` (68 codes; Gemini returned a prose essay rather than the
  schema, so a light Sonnet agent extracted its per-code claims), and
  `keyResearch.claude.jsonl` (498, our own agent pass).
- `scripts/mergeKeyResearch.mjs` cross-checks them into `keyReference.vetted.jsonl`.
  **Safety rule:** an equivalent ships as HIGH only when 2+ passes agree, or one pass
  says high AND cites a manufacturer catalog; anything weaker is held back and the row
  is flagged `needsReview` (the card shows "Check"). Cautions are unioned so a
  look-alike warning is never dropped. Result: **345 identified, 300 with a shown
  equivalent, 200 high / 101 medium, 45 flagged.** Things a human should settle are in
  `scripts/keyReference.conflicts.md` (section 1 = real decisions, section 2 =
  unidentified, leave blank).
- `scripts/importKeyReference.mjs` writes it to Firestore (identified-only, board
  annotations like "SAME AS B49B" filtered out).

**DEV done (live on staging):** `keyReference` auth-gated rule released (ruleset
`ea226e27-f862-473e-83d5-e8c7243821a6`), **344 docs imported**, read-back verified
(SC1 -> Ilco 1145 high, 01122BE -> Cole Y144 high, etc.).

**App (`src/`):** `src/lib/keyReference.ts` (model + index + resolve, reuses the
keyBoard `normCode` so a reference matches the same model strings); `executeInventoryLookup`
(`ai/actions/collections.ts`) attaches each key's reference at the same seam as its
board location and the chat lead line carries a one-line hint; `InventoryCard.tsx`
renders the panel. Gate: `tsc -p tsconfig.app.json --noEmit` clean, `yarn build` green,
eslint baseline-only (the one InventoryCard react-refresh warning from `register` beside
components).

**Verify on staging (`ink-toner-moore.pages.dev`, needs the dev login):** in AI Mode,
look up a key (SC1, KW1, 01122BE, HR1) -> the inventory card shows a "Key reference"
panel with keyway + equivalents + cautions.

**PROD when this ships to `main`:** add the `keyReference` auth-gated rule to PROD and
run `node scripts/importKeyReference.mjs <prod-SA> inktonermoore --identified-only` (no
prod SA on this machine). DEV-only right now.

**Open / follow-ups:**
- **45 flagged rows** want a human eye (29 are genuine cross-numbering-system
  equivalent conflicts, e.g. `1588` Curtis B90 vs Y158). A targeted research agent can
  adjudicate; then re-run the merge + re-import DEV (no code push needed - the app reads
  live Firestore). The shared 200-call WebSearch cap limited the fill agents to identity
  confirmation (no new equivalents) on the batches that ran after it was spent.
- The **classic StaffInventory key card** does not yet show the reference (only the AI
  card does). Add it there if wanted.
- **Transcription-error candidates** the agents surfaced: `01122x` is really Ilco
  `O1122x` (letter O); `VI1I`/`VI1IG` likely `VR1`/`VR1G`; `CO1O8` likely `CO108`;
  several board-position collisions (`64D`/`D01M` at A29, etc.). Fix at the board data
  if confirmed against a physical blank.
- First research run was **14 Opus agents** and it blew Parsa's usage cap; salvaged 8
  batches, filled the rest with light Sonnet agents. See the `westbrook-agent-cost`
  memory: subagents inherit the session model, keep research fan-outs small/cheap.

## START HERE (senior review + fixes, 2026-09-08 later)

**Next session is for (Parsa, planned xhigh):** integrate the KEY RESEARCH. Parsa now
has both the ChatGPT and Gemini key-equivalents/keyways research. Plan: agents analyze
and cross-check the two research outputs against each other AND do their own research,
then integrate the vetted result into the app (a `keyReference` collection, per the
2026-09-08 key-board brief below and `docs/ui-rehaul/key-research-prompts.md`). Save the
raw research as `scripts/keyResearch.{chatgpt,gemini}.jsonl`, diff, human-vet, then
import. The key models are in `scripts/keyModels.csv` (~498). This is a build session.

**What THIS session was:** a senior pass over the AI Mode implementation while Parsa
waited on that research. Read the whole AI layer, ran two audit agents (executors/cards
+ proxy/schema), made safe fixes, and shipped a committed parser test harness. Full
findings and the recommendation list were given to Parsa in chat (not all are in the repo).

**Stack tip is now `ai-mode-review-fixes`** (stacked on `key-board-in-app`), pushed;
`origin/dev` fast-forwarded to its tip (`c6677df`). **Prod (`main`) untouched**
(`0ffa16c`). Tree clean. Gate: `tsc -p tsconfig.app.json --noEmit` clean,
`yarn build` green, eslint baseline-only, and `node scripts/parser-tests/run.mjs`
green (24/24).

**Shipped this session (two commits):**
1. `fix(ai): charge the real receipt total, clear stale pickup date, log failed writes`
   - **Bug:** a compound `attach.pay` ("charge her card") on a shipping / key /
     packing receipt recorded a **$0.00** transaction, because `chargeAmount`
     (`purchaseRecorder.ts`) read only the flat `price` field, which those receipts
     do not carry. Now it charges the receipt TOTAL (every line plus its tax) via the
     shared `receiptIntentToCartLines` + `cartTotal`, so the recorded amount matches
     the printed receipt. Flat refill/supplies are unchanged (same value).
   - **Bug:** `executeCartridgeStatus` never cleared `dateCompleted` when an order
     left `picked_up`, so a re-opened order still showed a "Picked up" date. Now
     cleared on any non-pickup status.
   - Added `console.error` to the silent write-path catches (timesheet executor, the
     confirm chain's recordPurchase/buildLabel/executor) so a failed Firestore write
     is not invisible at the counter.
2. `test(ai): add an offline parser regression harness` (`scripts/parser-tests/`):
   esbuild-bundles the deterministic engine (jspdf/firestore stubbed) and asserts
   with `node:test`. Run `node scripts/parser-tests/run.mjs`. **Use this instead of
   rebuilding a throwaway harness each session**; add the utterance when a parser fix
   lands.

**Verify on staging (Firestore-writing, could not test locally):**
- `attach.pay` on a shipping receipt now records the real total, not $0.
- Re-opening a picked-up refill clears the pickup date on the card.

**Flagged to Parsa, NOT changed this session (his call / needs scope or a redeploy):**
- **Manager PIN worker security** (`proxy/src/manager.js`): no rate limiting on
  `/manager/unlock`, single SHA-256 (not a slow KDF), the CORS check is bypassable by
  omitting the Origin header, `/manager/lock` and `/unlock` mint a Firebase custom
  token for a caller-supplied `uid`, and first-run set-pin is unauthenticated (TOFU).
  All on the DEV worker; manager mode is not on prod. Hardening was already an open
  follow-up; left for a deliberate pass + redeploy.
- **Payment records per-intent, not per-final-receipt:** `attach.pay` runs on the one
  confirmed intent, before Finish builds the combined cart receipt, so a multi-item
  open receipt can still under-record. The $0 bug is fixed; the architectural move
  (run pay at cart finalize) is a bigger change, deferred.
- `key_location` is a 7th action beyond the six-action PHASE-2-ARCH contract, and the
  proxy has no `key_location` enum (fine while the deterministic route stays high
  confidence, but the LLM would misroute a board write it ever sees). AI inventory
  create omits `price`/`cutCode`; `purchase` action has no executor (latent).

## START HERE (fresh-session brief, 2026-09-08)

**Next session is for:** Parsa's staging review of the key-board work on
`ink-toner-moore.pages.dev` (needs the dev staff login + real DEV Firestore),
then the key-model research pass.

**Where things stand (verify against `but status`):**
- Stack tip is **`key-board-in-app`** (stacked on `ai-receipt-chip-packing-fixes`
  -> the older board stack). Pushed; `origin/dev` fast-forwarded to its tip
  (`7428138`). **Prod (`main`) untouched** (`0ffa16c`). Tree clean.
- Gate (run 2026-09-08): `tsc -p tsconfig.app.json --noEmit` clean, `yarn build`
  green, eslint on changed files baseline-only (one react-refresh warning on
  InventoryCard, which exports `register` + types beside components).
- Open PRs: only **#1 `docs-align-claude-md`** (pre-existing, not this session).

**Built this session (do NOT rebuild):**
0. **Two AI parsing fixes** (`ai-receipt-chip-packing-fixes`, on dev): the Receipt
   quick action + a bare key code ("receipt kw1") now routes to a key receipt at
   0.8 confidence instead of triggering the LLM receipt-or-inventory clarify; and
   packing ("box $5") is stripped before per-item shipping-cost extraction so
   reordering it no longer misprices a shipment. Known ceiling stands: arbitrary
   reordering of courier/tracking/price is still the heuristic parser's limit (the
   durable fix is LLM structured item extraction via the proxy).
1. **The key board now lives in the app, not the spreadsheet.** The shop's
   dictated `key_inventory_master.xlsx` (10 rows A-J, up to 92 slots, ~500 keys)
   was a one-time seed. Parsed it (`scripts/keyBoardSeed.json` via
   `scripts/seedKeyBoard.mjs`) and wrote one doc per position into a new
   **`keyBoard`** Firestore collection. **DEV seeded (691 positions)** and an
   auth-gated `keyBoard` rule released (ruleset `9aff82bb-...`). `src/lib/keyBoard.ts`
   is the new source of truth (replaces the deleted static `lib/keyLocations.ts`):
   types, brand-strip normalization, read/write helpers, code->positions index,
   and the Review checks.
2. **Editable board grid + Review tab** on the Inventory page
   (`StaffInventory.tsx`, `KeyBoardMap.tsx`): full A-J grid from Firestore, click
   a filled slot to search it, an Edit toggle to set/move/free any slot (writes
   Firestore). New **Review** tab lists auto-checks (same blank in 2+ spots, blank
   with no price, sheet-flagged slots, unidentified items, priced-but-not-placed)
   with a Find jump. Per-key badge + AI inventory card read the live board.
3. **AI Mode board edits** (`key_location` action): "put SC1 in B3", "move HR1 to
   H1", "B3 is empty", "clear A7". Immediate; only fires on a real placing cue so a
   bare code stays a lookup. Inventory lookup attaches each key's live location.
4. **Deep-research prompts** (`docs/ui-rehaul/key-research-prompts.md`): two tuned
   prompts (ChatGPT + Gemini) + shared schema for key equivalents/keyways/
   explanations across the ~498 models (`scripts/keyModels.csv`). Research itself
   is deliberately deferred; run the prompts, save as
   `scripts/keyResearch.{chatgpt,gemini}.jsonl`, diff, then a human vets before
   importing into a `keyReference` collection.

**Verify on staging (could not be done locally; demo Firebase denies reads/writes):**
- The board renders A-J from DEV `keyBoard`, edits persist, Review alerts look right.
- AI "put SC1 in B3" etc. writes the board and the card shows the new location.

**PROD when this ships to `main`:** add the `keyBoard` auth-gated rule to PROD and
run `node scripts/seedKeyBoard.mjs <prod-SA> inktonermoore` (no prod SA on this
machine). The board data is DEV-only right now.

## START HERE (fresh-session brief, 2026-09-07)

**Next session is for:** Parsa's staging review of this session's work on
`ink-toner-moore.pages.dev` (needs the dev staff login and real DEV Firestore to
exercise pricing/writes), then folding in feedback.

**Where things stand (verify against `but status`):**
- Stack tip is **`timesheet-visual-mode`** (stacked, bottom to top:
  `manager-schedule` -> ... -> `ai-extract-routing-fixes` -> `key-location-map`
  -> `receipt-redesign` -> `ai-keys-shipping-fixes` -> `timesheet-visual-mode`),
  all pushed. `origin/dev` fast-forwarded to its tip (`f0f141b`). **Prod (`main`)
  untouched** (still `0ffa16c`).
- Tree clean. Gate: `tsc -p tsconfig.app.json --noEmit` clean, `yarn build`
  green, eslint baseline-only (the usual react-refresh warnings on files that
  export a hook beside a component).

**Built this session (do NOT rebuild):**
1. **Key location map + visual board** (`key-location-map`, then `key-board-map`):
   the board layout is now one source of truth in `src/lib/keyLocations.ts`
   (`KEY_BOARD` -> derived `KEY_LOCATIONS` model->slot). Rendered as a **"Key board"**
   on the classic Inventory page (`StaffInventory.tsx`) showing every slot with its
   blank, F1 as **Empty** and B1 as **Not identified**; clicking an occupied slot
   searches it, and each key card shows its board location. The AI inventory card
   reads the same map. Layout: A1=01122BE, C1=C088, D1=CO10, G1=CLB2, H1=HR1 Brass,
   I1=HR1 Nickel-Plated, J1=IN33, K1=LRD-1D/LD1; B1 unknown, F1 empty. HR1 sits in
   H1 and I1 and resolves to "H1 / I1".
   - **Verified against DEV keyInventory:** only 01122BE, CLB2, HR1 (stored as ONE
     model, not split by finish), and IN33 exist as models; **C088, CO10, LRD-1D,
     LD1 are NOT in the DB**, so their per-key badge will not show until a matching
     model is added (the board map shows them regardless). Equivalents live in the
     `notes` field on each key (e.g. 01122BR notes "Y104").
2. **Receipt/label PDF redesign** (`receipt-redesign`, `src/lib/simpleReceipt.ts`):
   rewrote the one shared generator. Editorial header, details block, itemized
   table with a column header, boxed totals, footnote, footer. Ink-light for B&W
   (no heavy fills, only hairlines + faint gray tints). Fixes a real bug where a
   long item list ran off the page: now paginates (repeats the table header, slim
   continuation header, Page X of Y) and auto-picks a compact density to fit one
   page when it can. Price-less 4x6 label drops the amount column (no misleading
   $0.00). Switched to the named `{ jsPDF }` import.
3. **AI: keys + fuller shipping + lookup ranking** (`ai-keys-shipping-fixes`):
   - Shipping receipts carry the full service name (UPS Express Saver, FedEx
     Ground) AND the tracking number on the line, and the finished receipt keeps
     the customer name/phone/email (the cart's Finish lost them before).
   - Keys understood: a bare code stays a price/stock lookup; several keys or a
     quantity ("2 kw1s 1 y1 and 2 sc4s"), or a key on a receipt (or the "Receipt"
     quick action + "kw1"), become priced key line items pulled from inventory
     (`resolveKeyPrices` in `src/ai/keys.ts`, run after parse in `context.tsx`).
   - Inventory lookup ranks exact match first (searching "Y1" puts Y1 at top).
4. **Timesheet + Schedule visual mode** (`timesheet-visual-mode`,
   `src/pages/StaffTimesheet.tsx`): a List/Visual toggle on both tabs (persisted,
   Visual default). Visual Schedule is a weekly calendar time-grid (hour rail, day
   columns, color-coded shift blocks lane-packed, today tinted with a live
   current-time line, manager add/edit, read-only when locked). Visual Timesheet
   is a per-employee hours bar chart. Shift dialog gained a manager Delete.

**DEV data change this session (not code):** set KW1 / SC1 / WR5 prices to **3.57**
in DEV `keyInventory` via the dev SA REST API (were 3.68). PROD unchanged.

**Verify on staging (could not be done locally; demo Firebase denies reads/writes):**
- Key receipts price correctly from DEV `keyInventory` and the totals are right.
- `KEY_LOCATIONS`: the card resolves a slot only when the searched/stored key
  MODEL string matches a map key. If DEV `keyInventory` stores these under
  different spellings than Parsa's (e.g. "HR1-B" vs "HR1 (Brass)", "01122" vs
  "01122BE"), the lookup shows "Location coming soon"; add the stored spelling as
  an equivalent once seen on staging.
- Shipping receipt shows service + tracking + customer end to end (verified by
  offline PDF render; confirm with a real login + LLM path).

**Caveats / follow-ups:**
- Shipping+key combined: keys land on the FINAL receipt, but the shipping slip
  PREVIEW total is shipping-only (the shipping spec has no key field); the chat
  and downloaded receipt are correct. Add a slip "Keys" row if Parsa wants it in
  the preview.
- Employee colors repeat past 8 employees (names always shown, so still legible).
- **Email-to-print feature (discussed, NOT built):** customers email files to an
  address, staff see them in the portal. Recommended path: move DNS from Porkbun
  to Cloudflare, use an Email Worker (reuses the existing Worker + `FIREBASE_SA`)
  to store attachments in Firebase Storage + a `printJobs` Firestore doc, staff
  "Print Inbox" page reads it. Its own effort; scope it before building.
- **PROD:** none of this is on prod. Mirror DEV key prices + any new rules and
  redo the pricing when the rehaul ships to `main`.

## START HERE (fresh-session brief, 2026-09-06)

**Next session is for:** Parsa's staging review + smoke-test of the AI-Mode parsing
overhaul on `ink-toner-moore.pages.dev`, then folding in his feedback. Not a numbered
plan step; this is post-rehaul work on the AI intent parser, stacked above the rehaul.
Earlier open work still stands too (manager mode / schedule / slip GST review from the
2026-09-05 sessions below).

**Where things stand (verify against `but status` before trusting):**
- Branch **`ai-extract-routing-fixes`** stacked on `manager-schedule`, pushed.
  `origin/dev` is fast-forwarded to its tip (`902259b`), so Cloudflare staging
  rebuilds with all of it. **Prod (`main`) untouched.**
- Tree **clean**, local `ai-extract-routing-fixes` == `origin/dev`.
- Open PRs: only **#1 `docs-align-claude-md`** (pre-existing, not this session's).
- **Gate as observed (2026-09-06):** `tsc -p tsconfig.app.json --noEmit` clean;
  `yarn build` green; `eslint` on changed files is baseline-only (pre-existing `any`
  in `firestore.ts`; one benign `react-refresh/only-export-components` on
  `ConfirmationCheck.tsx` because it exports `useConfirmationDraft` beside the
  component - same pattern as the other flagged hooks). No new problems.
- **Testing:** a standalone offline harness (esbuild-bundles the real `ai/` modules,
  no network) covering ~90 routing/extraction/segmentation/follow-up/shipping
  assertions was run green. It lives in this session's scratchpad, NOT committed
  (repo has no test framework). If you want it in-repo, add under `scripts/`.

**Already built this session - do NOT rebuild (see "AI-Mode parsing overhaul" below):**
1. **Extractor fixes:** money no longer misreads a trailing `$` (`53$ 4167382277`);
   phone no longer slices a tracking number (digit-boundary guards).
2. **Router:** bare code (`KW1` / `KW1?`) -> inventory_lookup; a courier/tracking with
   a real sale signal -> shipping receipt, a bare courier/tracking -> track;
   phrase-tolerant key + inventory-write routes; tightened status guard.
3. **Clarify card** shows only the routes in question (proxy emits `clarifyOptions`).
4. **Multi-action:** one utterance can hold several actions; immediates run, confirms
   queue one slip at a time (`ai/segment.ts` + `ai/context.tsx`).
5. **Multi-item shipping:** several parcels in one utterance -> one receipt with an
   item each. Splits on separators AND at each courier name (handles run-ons and no
   spaces), keeps commas-inside-numbers/one-item intact.
6. **Conversational follow-ups:** with a slip open, "make it $40" / "no gst" / "change
   the courier to FedEx" / "add another Purolator to Calgary $15" edit that slip
   (`ai/followup.ts`).
7. **City + packing:** known Canadian cities recognized however typed (lowercase, no
   "to" cue); packing supplies (`box $4`, `large box $10`) captured, shown on the slip
   as a "Packing" section, and added to the receipt total on confirm.

**Constraints that bite (append, never trim):**
- **Prod path untouched:** never edit `.github/workflows/deploy.yml`, `public/CNAME`;
  never point anything at `main`. Prod deploys `main` -> GitHub Pages.
- **The Worker is SHARED** (`inktonermoore-ai-proxy`, serves both AI routing and
  `/manager/*`). Do not break the root routing path when editing it; re-test with a
  POST `{"utterance":"..."}` after any deploy. Current worker version deployed this
  session includes `clarifyOptions` in the routing schema/prompt (verified: KW1?,
  the shipping utterance, an ambiguous clarify, and `/manager/status` 200).
- **Routing vs extraction split:** the LLM (Gemini Flash Lite) only picks the ACTION;
  the deterministic engine owns every field value AND segmentation/multi-item/packing
  extraction. So parsing is consistent regardless of the model, and a confident local
  route is never flipped by the LLM. Do not move value extraction into the model.
- **DEV rules require the manager claim** to write `scheduleShifts`/`appSettings`.
  A signed-in but non-manager session gets 403 on those writes - correct, not a bug.
- **No prod Firebase SA on this machine.** DEV rules/claims are done via the dev SA
  at `/home/user/Programming/InkTonerMoore/inktonermoore-dev-firebase-adminsdk-*.json`
  (outside the repo). PROD activation is a separate, manual step.
- No em dashes anywhere. Style off `themeClasses`, not raw `dark:`.
- **Wrangler is authenticated** on Parsa's Cloudflare account; `cd proxy && npx
  wrangler deploy` works from here. Worker secrets set on dev: `GEMINI_API_KEY`,
  `FIREBASE_SA`, `PIN_PEPPER`.
- **`gh`'s git credential helper is broken in this sandbox** (`.gh-wrapped: No such
  file`). Push with an inline helper:
  `git -c credential.helper='!f(){ echo username=x-access-token; echo "password=$(gh auth token)"; };f' push origin <sha>:refs/heads/<branch>`.
  `but push` fails on the same cause.

**Open questions (fold answers in as their own commits; do not invent one):**
- Deterministic parser has a ceiling on free-form text; the real fix for arbitrary
  multi-item shipping is LLM-driven structured item extraction (proxy returns a
  `shipmentItems`/`packing` array), which is a bigger change. Do it if Parsa wants
  robustness beyond the current heuristics.
- Per-item follow-up targeting ("change item 1 to FedEx") - today a follow-up edit
  merges into the LAST shipment item or appends. Add index targeting if wanted.
- (Carried) Auto-lock manager mode on reload? Rate-limit `/manager/unlock` + longer
  PIN? Per-employee PINs now or later? (see 2026-09-05 sections).

**Working rules:**
- Env: `export PATH="/nix/store/zm0k3k5802qlww0llyl13s7hiw0jd6yl-nodejs-24.18.1/bin:$PATH"`
  and `COREPACK_ENABLE_DOWNLOAD_PROMPT=0`, then `corepack yarn ...`.
- Gate before every commit: `corepack yarn tsc -p tsconfig.app.json --noEmit`,
  `corepack yarn build`, and `corepack yarn eslint <changed files>` (baseline-only
  is the bar).
- To exercise the parser offline fast: esbuild-bundle `ai/providers/deterministic.ts`
  + `ai/segment.ts` (+ `ai/shipping.ts`, `ai/followup.ts`) with an `@`->`src` alias,
  import from a data: URL, call `new DeterministicProvider().parse(...)`. Runs with no
  network; the LLM only affects routing on ambiguous cases.
- VC via GitButler, one branch per session, coherent commits. Git + dev promotion
  are handled autonomously for this project (per the user).
- Firestore rules are console-managed (not in repo); deploy to dev by minting an SA
  token and calling the Rules REST API (a working script pattern was used earlier).

**Still placeholder / not customer-ready:** no manager PIN is set on dev yet (first
"Manager sign in" runs the set-PIN flow); Moneris device-send remains stubbed
(pre-existing); packing edit in the slip is remove-only (add is via the utterance or
the Pack quick-actions); item-2 shipment tax uses the province default when the city
is unknown.

---

## AI-Mode parsing overhaul (2026-09-06)

All on branch `ai-extract-routing-fixes` (stacked on `manager-schedule`), pushed, and
`origin/dev` fast-forwarded to its tip (`902259b`). Prod untouched. This was a
multi-round session driven by Parsa testing the AI-Mode Receipt/shipping flow and
reporting failures; each was fixed at the root with an offline test harness rather
than case-by-case. Commits (bottom to top):

- `fix(ai): stop money and phone extractors from grabbing the wrong number`
- `feat(ai): route bare codes and priced shipments right, tighten clarify`
- `feat(ai): sturdier extraction and routing across the board`
- `feat(ai): handle several actions in one utterance`
- `fix(ai): a bare courier + tracking number is a lookup, not a receipt`
- `feat(ai): parse several shipment items from one utterance`
- `feat(ai): conversational follow-ups edit the open slip`
- `fix(ai): two labels on separate lines are one receipt, not two`
- `fix(ai): split a run-on shipment at each courier name`
- `feat(ai): recognize cities however typed, and packing supplies on a receipt`

Key files: `src/ai/extract.ts` (all field extractors incl. `extractShippingCost`,
`extractCity` + Canadian-cities list, `extractPacking`), `src/ai/providers/
deterministic.ts` (router + `extractShipmentItems` with courier-boundary splitting +
`looksLikeInventoryLookup`/`looksLikeShipmentSale`), `src/ai/segment.ts` (multi-action
split + adjacent-shipping coalesce + `probeRoute`), `src/ai/followup.ts` (slip edits),
`src/ai/context.tsx` (batch flow + queue + follow-up branch), `src/ai/actions/
cartLines.ts` (packing lines), `src/components/ai/ConfirmationCheck.tsx` (Packing
section), plus `proxy/src/worker.js` (clarifyOptions + KW1/shipping prompt examples,
DEPLOYED this session).

Verified in a real browser (dev server + `VITE_DEV_BYPASS_AUTH=true`): the reported
shipping utterance, a mixed punch+note+refill queue, multi-item shipping (2-3 items),
run-on and glued couriers, follow-up field edits / tax toggle / item append, cities,
and packing (`box 4$` shows a Packing line and lands on the receipt). Firestore-writing
executors error on the demo config locally (expected); routing/extraction/UI are what
was checked.

**Known ceiling (told to Parsa):** this is a heuristic deterministic parser. It handles
the common orderings and the reported edge cases, but pathological reorderings/interleaving
can still mis-split. The durable fix is LLM-driven structured item extraction (see open
questions). Item-2 tax uses the province default when a city is unknown.

---

## Real manager protection + slip GST (2026-09-05, same session cont.)

All on branch `manager-schedule`, pushed, and `origin/dev` fast-forwarded to it
(Cloudflare staging rebuilds). Prod untouched. The user asked to (a) handle git
and dev promotion autonomously (see the WESTBROOK memory), (b) make manager
protection REAL, not just a client PIN, keeping one shared login + a PIN.

- **Slip GST rework** (`ConfirmationCheck.tsx`): removed the confusing "tax incl."
  toggle. The price field is just the pre-tax price. When GST is on, the
  "Total (incl. GST)" row is itself editable and two-way with the price (type the
  after-GST total and the price back-solves, and vice versa) using
  `netFromGross`/`grossFromNet`. Browser-verified both directions.

- **Real manager mode (server-enforced).** A client PIN can't be a security
  boundary, so:
  - **Worker** `proxy/src/manager.js` (routed under `/manager/*` in `worker.js`,
    AI routing untouched): verifies the PIN server-side (SHA-256 with a
    `PIN_PEPPER` secret; hashes stored in Firestore `accessPins`, which clients
    cannot read) and mints a Firebase custom token with a `manager` claim for the
    caller's uid. Endpoints: `status`, `set-pin` (change needs the current PIN),
    `unlock`, `lock`. Secrets set on the worker: `FIREBASE_SA` (dev admin SA),
    `PIN_PEPPER`. Deployed to `inktonermoore-ai-proxy` (URL
    `https://inktonermoore-ai-proxy.inktonermoore.workers.dev`).
  - **Client** (`lib/managerAuth.ts`, `ManagerModeContext.tsx`): unlock calls the
    worker then `signInWithCustomToken`, so the session's ID token gains the
    claim; `isManager` is read from the claim via `onIdTokenChanged`. Lock mints a
    claimless token. Dev bypass keeps a local toggle. `ManagerPinDialog` gained a
    current-PIN field for changes.
  - **DEV Firestore rules** (console, not in repo) now: `scheduleShifts` and
    `appSettings` writes require `request.auth.token.manager == true` (reads still
    any authed staff); `accessPins` is admin-only (`if false`). Verified end to
    end on dev: manager token writes 200, staff token 403, staff read of
    accessPins 403. Current released ruleset `791d84cc-...`.
  - **Manager mode persists until Lock or logout** (the claim rides the session).
    Noted as a possible footgun on a shared counter browser; auto-lock-on-reload
    is a easy follow-up if wanted.

**Still open / follow-ups:**
- **PROD**: none of this is on prod. When the rehaul ships to `main`, mirror the
  DEV rules to PROD, deploy the worker with the PROD service account + a
  `PIN_PEPPER`, and confirm `VITE_AI_PROXY_URL` is set for prod. There is no prod
  SA on this machine.
- **Brute-force**: `/manager/unlock` has no rate limiting yet. Recommend a 6+
  digit PIN and add per-IP/uid throttling (KV or Durable Object) as hardening.
- **Employee PINs (maybe later, per the user):** `accessPins` carries a `role`
  per record and the worker matches by PIN, so per-employee PINs/roles can be
  added without changing the client/worker contract.
- No PIN is set on dev yet (test data cleaned up); first "Manager sign in" runs
  the set-PIN flow.

## Schedule + manager PIN (2026-09-05, later session)

Branch **`manager-schedule`** stacked on `phase2-followups`, pushed to
`origin/manager-schedule` (tip `41e5a72`). Two commits:
- `fix(theme): hard-reset the default to light for everyone` - bumps the theme
  localStorage key (`staff-theme` -> `staff-theme-v2`) so every browser's saved
  preference is dropped once and lands on light. This closes the long-open
  "theme force-reset" question. A later toggle persists under the new key.
- `feat(timesheet): manager-PIN-gated weekly schedule` - answers "timesheets
  should be doable through classic too" (they already were; the real ask was a
  manager-built schedule).

What landed for the feature:
- A **reusable manager mode** (soft gate): `src/lib/managerAuth.ts` (SHA-256 of a
  salt + PIN via Web Crypto, stored in a single `appSettings/manager` Firestore
  doc as `pinHash`), `src/contexts/ManagerModeContext.tsx` (`useManagerMode()`
  exposing `isManager`, `pinIsSet`, `promptUnlock`, `promptChangePin`, `lock`;
  renders the dialog itself), and `src/components/ManagerPinDialog.tsx` (set-PIN
  / unlock modal). Mounted in `App.tsx` wrapping the app. `isManager` is
  session-only React state (clears on reload). Built generic on purpose so the
  future site-content editor and settings can gate the same way.
- A **Schedule tab** on the Timesheet page (`src/pages/StaffTimesheet.tsx`): a
  Sunday-start weekly view (prev/next/this-week) of planned shifts grouped by
  day; all staff read it. Add / edit / delete shifts show only in manager mode;
  a locked user sees "Manager sign in". Shifts: `src/lib/schedule.ts` model +
  helpers, new `scheduleShifts` collection, `generateShiftId` (`SHF-`) in
  `lib/firestore.ts`. AI Mode is untouched (this is the classic-page path).
- Gate: `tsc -p tsconfig.app.json --noEmit` clean, `yarn build` green, lint on
  changed files is baseline-only (pre-existing `any` in `firestore.ts`/
  `ThemeContext.tsx`, plus the benign react-refresh warning on `useManagerMode`,
  same pattern as ThemeContext/AiContext). Browser-verified locally (auth
  bypass, light theme default confirmed): tab switch, schedule week view,
  read-only lock state, and the set-PIN dialog all render with no React errors.
  Firestore reads/writes are permission-denied on the demo config (expected).

**BLOCKERS before this works on staging (needs Parsa):**
1. **Two new Firestore collections need auth-gated rules on DEV** (and later
   PROD): `appSettings` and `scheduleShifts` both need
   `allow read, write: if request.auth != null`, like the earlier
   `employees`/`timeEntries`/`transactions` fix. No Firebase service account is
   in keyvault this session, so this must be added in the Firebase console.
   Without it the schedule loads empty and the PIN cannot be set.
2. **Not promoted to `origin/dev`.** `origin/dev` is still at `phase2-followups`
   (`4958ca2`). Promoting is a clean fast-forward to `41e5a72` once the rules
   are in; left as Parsa's call.

**Design note (flagged to Parsa):** the PIN is a SOFT gate - it stops accidental
edits by counter staff, but any signed-in user with devtools can bypass it while
Firestore rules still allow any authed write. Real enforcement means a rule keyed
on a manager identity (a manager-UID allowlist or a custom claim). Harden when
ready. Open follow-up: the schedule is not exposed through AI Mode (classic only,
as asked); add a `schedule` action later if wanted.

## Phase 2 follow-ups (2026-09-05, later session)

Cleared several of the "watch-outs" the Phase 2 build left. Two new branches, both
pushed:
- **`phase2-followups`** (stacked on `ui-rehaul-phase2`, tip `40a2336`): fixes the
  deep-linked standalone tool-page icon badge (StaffHeader used `iconColor` as a
  gradient, but the pages pass a text-color class matching the in-shell path, so
  the badge rendered as a stopless/broken gradient - now a neutral badge with the
  icon in its tool hue, consistent both paths), and drops the stale `AiOverlay`
  comment in `src/ai/actions/index.ts`. Gate: `tsc -p tsconfig.app.json --noEmit`
  clean, `yarn build` green, lint clean on changed files.
- **`docs-rehaul-drift`** (stacked on Parsa's `docs-align-claude-md`, tip
  `422da28`): fixes doc drift in `CLAUDE.md` and `README.md` to match the shipped
  rehaul (AI Mode as the main screen via the shell layout route, StaffDashboard /
  FeatureProtectedRoute / customer Requests gone, only `yarn.lock`, html2canvas /
  recharts removed, real type-check command, new timesheet/transactions
  collections + console-rules note). It went on its own branch because CLAUDE.md's
  content lives on `docs-align-claude-md`, not on the rehaul stack, so the doc edit
  depends on that branch while the code fix depends on the rehaul stack. The
  WESTBROOK project entry (`~/.claude/projects.d/WESTBROOK.md`, not in the repo)
  was updated the same way.

Resolved from the Phase 2 watch-out list below:
1. **Proxy redeployed** by Parsa (`cd proxy && npx wrangler deploy`), version
   `996712c4`. The LLM path now routes to the new actions.
2. **DEV Firestore rules added** for `employees`, `timeEntries`, `transactions`
   (auth-gated read/write) via the Firebase Rules API using the dev service
   account. New DEV ruleset `37ff7ca4-d89d-4700-99fa-dbbb9a3db910` released.
   **PROD still needs the same three rules added when the rehaul ships to `main`.**

Public-home polish (same `phase2-followups` branch, also on `origin/dev`): the
Track-a-parcel and refill-status cards now fill their width (were pinned to a
narrow left column, leaving a big empty right gap) and sit in a 2-col grid on
desktop; public content widened to `max-w-6xl`; the contact email wraps
(`break-all`) so its `.com` no longer spills under the store map; the map zooms
slightly on hover/focus. Theme default confirmed **light** for a fresh visitor
(verified: no `dark` class, `colorScheme: light`) - any dark view is a saved
`staff-theme` toggle in that browser, not the default.

Follow-up redesign (Parsa's review of the above): the courier picker in
`SmartTracker` was three large stacked buttons, so Track-a-parcel overflowed the
viewport and towered over the short refill card. Now the couriers are a compact
3-across row of logo tiles (fits without scrolling), the two self-serve cards are
equal height (`lg:items-stretch` + `h-full`), and the refill form is vertically
centered so the pair reads as a balanced set. Verified in-browser at 1280px and
390px, both cards ~equal height, mobile couriers in one row. **This is the state
Parsa will review next session; open question is still the theme force-reset (see
below) - the default is already light, but existing browsers with a saved dark
toggle keep it until they toggle back or we bump the `staff-theme` storage key.**

Still open: single artifact slot in compound flows (design decision, needs Parsa);
`KEY_LOCATIONS` map in InventoryCard is empty (needs Parsa's A1:KW1-style data);
standalone `purchase` action has no route/executor (only `attach.pay` is wired).
Not pushed to `origin/dev` - staging promotion of these follow-ups is Parsa's call
during his review.

## PHASE 2 BUILT (2026-09-05) - the latest track

Parsa lifted the review gate and asked to build Phase 2 in one session. It is
built and on staging. Architecture contract for the whole phase:
`docs/ui-rehaul/PHASE-2-ARCH.md` (read it before touching the AI layer - it
defines the action model, the artifact-renderer registry, and the compound-attach
seam). Built foundation-first, then fanned out to per-action agents.

- **Branch `ui-rehaul-phase2`** (stacked on `ui-rehaul`), pushed, tip `3f5506c`.
  `origin/dev` fast-forwarded to it, so `ink-toner-moore.pages.dev` rebuilds with
  Phase 2. **Prod (`main`) untouched.** Six commits (contract, Wave-1 foundation,
  Wave-2 docs, Wave-2 slip, Wave-2 cards, Wave-3).
- **Gate:** `corepack yarn build` GREEN and the REAL type-check
  `corepack yarn tsc -p tsconfig.app.json --noEmit` clean. NOTE: the root
  `tsconfig.json` is solution-style with empty `files`, so plain
  `corepack yarn tsc --noEmit` is a NO-OP - always type-check with `-p
  tsconfig.app.json`. Lint: no new errors; only the documented baseline
  (`firestore.ts:42/54` any) and benign `react-refresh/only-export-components`
  warnings inherent to the card `register()` hook pattern.
- **What landed:**
  - New six-action AI model (Purchase, Receipt, Record, Note, Inventory,
    Timesheet). Internal cartridge_* ids kept and surfaced as "Record". Added
    `inventory_lookup` (read, immediate). **Follow-Ups removed end to end.**
  - **Compound `attach`** (pay + 4x6 label) chained around one transaction, with
    toggles on the confirmation slip foot.
  - **Artifact renderer registry** (`src/components/shell/artifactRegistry.tsx`):
    each action-state has a bespoke card in its own file under
    `src/components/ai/artifacts/` (ReceiptCard, RecordCard, NoteCard,
    InventoryCard, TimesheetCard, PaymentCard), registered one line each.
  - **Bug fixes:** both-sidebars-open no longer deforms the tool pages; the
    artifact persists after leaving AI Mode (with "show last"); tracking page UI
    fixed in the shell; the confusing "Model" field is gone from a supplies sale.
  - **Confirmation slip:** per-field OMIT toggle (circle left of a row, omits even
    a required field); GST two-way pricing (type pre-tax or tax-inclusive, other
    auto-derives, after-GST total shown); Note category is a fixed dropdown.
  - **Timesheet** feature end to end: `employees` + `timeEntries` collections,
    punch clock, CSV export, AI add/punch/view, tile enabled + route + card.
  - **Purchase (minimal, per Parsa's "simply note"):** a confirmed "charge card"
    attachment records the transaction to a `transactions` collection for later
    Moneris reconciliation and shows a payment card the counter marks approved or
    declined by hand. Device send is STUBBED (Moneris backend + certification not
    built - see `docs/moneris-a920-integration-research.md`).
- **NEXT SESSION is Parsa's staging review + smoke test** (needs the dev staff
  login; Firestore writes and the LLM path could not be exercised locally). Log in
  on `ink-toner-moore.pages.dev`, run each action, and confirm writes land in DEV
  Firestore. Watch-outs / follow-ups:
  1. **Proxy not redeployed.** `proxy/src/worker.js` gained the new actions in its
     prompt/schema but was NOT deployed (needs `cd proxy && npx wrangler deploy`,
     Cloudflare account). The deterministic router handles every new action offline,
     so staging works; the LLM path just will not route to the new actions until
     redeployed. A stale `followup` LLM response now fails schema and degrades to
     deterministic (fine).
  2. **New Firestore collections need rules + edition on DEV (and later PROD):**
     `employees`, `timeEntries`, `transactions` need `allow read, write: if
     request.auth != null` added to the ruleset (managed in Firebase, not in the
     repo), like the earlier `refillInventory` fix. Without it the timesheet and
     purchase writes will be permission-denied.
  3. **Single artifact slot:** in a compound "refill + charge + label" flow the
     chain runs primary -> pay -> label and each `addResult` replaces the one
     artifact, so the last step's card wins the rail (the chat carries the full
     trail). Fine for now; revisit if Parsa wants all three visible at once.
  4. **Key location map:** InventoryCard scaffolds a model -> cut-code lookup
     (`KEY_LOCATIONS` in InventoryCard.tsx, empty). Fill it when Parsa provides the
     A1:KW1 / A2:SC1 style map; the location edit persists a `cutCode` field on
     `keyInventory` docs (additive, StaffInventory ignores it).
  5. **Standalone `purchase` action** is in the union/schema but has no route or
     executor - only the `attach.pay` path is wired. Add one only if needed.
  6. **CLAUDE.md + the WESTBROOK entry** still describe the pre-rehaul overlay
     design; update them as part of the eventual merge-to-main PR (as the earlier
     handoff already flagged).

## At a glance (2026-09-05, session close)
- **Done and shipped to staging, awaiting Parsa's review.** Branch `ui-rehaul`,
  stacked above `ai-mode-overhaul`, pushed to `origin/ui-rehaul` (tip `a627dac`).
  `origin/dev` is fast-forwarded to that same tip, so Cloudflare Pages rebuilds
  `https://ink-toner-moore.pages.dev` with the rehaul. **Prod (`main`) untouched.**
- **Four commits:** `chore(cleanup)` (remove Lovable scaffolding, dead code, unused
  deps), `feat(ui)` (the whole rehaul), a docs handoff, and `feat(ui)` revisions
  (below).
- **Revisions after first review (commit `sxn`):** AI Mode tile is now a wide 2x1
  hero (was 1x2 tall); tool tiles redesigned with soft hue-tinted icon badges; the
  rail got an "Ink, Toner & Moore / Staff Dashboard" header; both side rails
  collapse on desktop to a slim reopen strip (state persisted in localStorage under
  `shell-left-collapsed` / `shell-right-collapsed`); the composer Pack quick-actions
  no longer wrap a lone pill (labels shortened, wrapped pills align under the first).
- **Parsa is reviewing next.** He verified the rail iteration; the rest of the
  redesign still needs his eye, plus the staging smoke-test.
- **Phase 2 is specified and waiting in `docs/ui-rehaul/PHASE-2.md`** (do not
  build it before Parsa's review lands). It reworks the AI Mode actions into
  Purchase / Receipt / Record / Note / Inventory / Timesheet (each with a
  purpose-built artifact card), builds the Timesheet feature, removes Follow-Ups,
  and carries a bug list (both-rails-open deforms tools, tracking UI, artifact not
  shown after leaving AI Mode, confusing receipt "Model" label, GST two-way /
  after-tax). Read that doc for the full spec.
- **Gate:** `corepack yarn build` GREEN. Lint is the documented baseline only
  (pre-existing `any` in `firestore.ts`/`validation.ts`/`tailwind.config.ts`/some
  `ui/*`, plus benign react-refresh warnings from shared-hook exports). No new
  errors introduced.
- **Browser-verified locally (dev server + auth bypass), light and dark:** the
  3-pane staff shell; the confirmation-in-artifact flow (utterance -> slip on the
  right rail with a pinned Confirm/Not now foot, extraction correct); tools render
  chromeless in the center (Cartridges, Receipts checked); the public site
  restyle; mobile single-column AI-first with the tile drawer.

## What changed
- **AI Mode is the main staff screen, not an overlay.** New shell in
  `src/components/shell/`: `StaffShell` (3-pane frame + responsive: rail drawer +
  artifact sheet on mobile), `TileRail` (AI 1x2 hero + 8 tool tiles that flood
  with a tool colour when active + `UserMenu` with email/logout/settings-stub +
  theme toggle), `ArtifactRail` (header / scroll body / pinned action foot),
  `AiChatPane` (the de-overlayed chat), `tiles.ts`, `ShellContext` (the
  `inShell` chromeless signal).
- **Routing:** `/staff/*` renders inside `StaffShell` via a layout route
  (`App.tsx`); `/staff/dashboard` redirects to `/staff/ai`. `FeatureProtectedRoute`
  (no-op) and the old `StaffDashboard` grid were removed.
- **Confirmation moved into the artifact rail.** The chat posts a short pointer
  line; the slip + its actions live on the right (`ArtifactRail` +
  `ArtifactActions`; `ConfirmationCheck` refactored to a shared `useConfirmationDraft`
  hook). `ArtifactKind` gained `'confirmation'`. The old `AiOverlay`, `TabDock`,
  and `ReceiptControls` are deleted; `CartPanel` is now an open-receipt strip.
- **Design tokens** refreshed in `ThemeContext` (counter/paper palette, IBM Plex
  via `index.html` + `tailwind.config.ts`). Two Lovable tells are neutralised at
  the token so they vanish app-wide: `gradient.title` is now solid,
  `backgroundFloating` is invisible.
- **Tools restyled** into the shell (chromeless via `useShell()`), Lovable tells
  stripped, slip data in `font-mono tabular-nums`. All firestore/logic preserved.
- **Public site** strong restyle, mobile-first, structure kept.

## Watch-outs / follow-ups
- **Not yet browser-verified on real staging** (needs the dev staff login) and the
  Firestore-writing actions still cannot be exercised against the demo config
  locally (expected permission errors in dev). Smoke-test on
  `ink-toner-moore.pages.dev` after the rebuild: log in, run the receipt/cartridge/
  confirmation flows, confirm writes land in DEV Firestore.
- **Deep-linked standalone tool pages** (not in the shell) have a minor cosmetic
  `iconColor` mismatch on `StaffHeader` (tool hue passed as a text colour, not a
  gradient). In-shell (the primary path) is correct. Low priority.
- `src/ai/actions/index.ts` has one stale comment mentioning `AiOverlay`. Harmless.
- Settings overlay is a stub (seam wired, no content). Timesheet tile is present
  but disabled ("Soon"), not built.
- To revert the staging promotion: point `origin/dev` back to `f1edae6` (its prior
  tip) via the GitHub refs API. `main`/prod was never touched.
- **Doc drift to fix before merging the rehaul to `main`.** The repo `CLAUDE.md`
  and the WESTBROOK project entry still describe AI Mode as an additive overlay
  that "mounts once in App.tsx outside <Routes> and touches no page component" and
  list the classic dashboard - all of which the rehaul deliberately replaced (with
  the user's go-ahead): AI Mode is the main screen via a shell layout route, tools
  render inside it, `StaffDashboard` and `FeatureProtectedRoute` are gone. Left
  those binding docs alone this session on purpose (they are still accurate for
  `main`, and rewriting the contract's invariants is Parsa's call). README's
  dep line was corrected (html2canvas/recharts removed); `CLAUDE.md` lines 48
  (lockfiles: only `yarn.lock` exists now) and 68-69 (html2canvas/recharts) are
  still stale. Update `CLAUDE.md` + the entry as part of the merge-to-main PR.
