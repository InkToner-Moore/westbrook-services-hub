# Designs: handoff (living state)

Spec: `~/Downloads/Designs feature - build prompt.md` (Parsa, 2026-12-05). Plan and
the places this build departs from the spec: `docs/designs/PLAN.md`.
Work happens in the worktree `/home/user/Programming/InkTonerMoore/westbrook-designs`
(of the WESTBROOK checkout), never in the V1 checkout.

## Session 1 (2026-12-05)

### Done

- **Staging off Google** (PR #27, merged into `dev`, live): Cloudflare Pages builds
  of the staging project get a noindex meta, `X-Robots-Tag: noindex, nofollow,
  noarchive` on every path, a disallow-all robots.txt and no sitemap
  (`vite.noindex.ts`, keyed on `CF_PAGES=1`). Prod builds in GitHub Actions, so the
  live site's output is unchanged. Checked on `ink-toner-moore.pages.dev`.
- **dev.inktonermoore.ca**: added as a custom domain on the staging Pages project
  `ink-toner-moore` (production branch `dev`, DEV Firebase), the same way
  `studio.inktonermoore.ca` is attached to `itm-studio`. Status: **pending, "CNAME
  record not set"**. The keyvault token has no DNS permission, so the record is the one
  step left (see "Waiting on Parsa").
- **DEV Firebase**: `dev.inktonermoore.ca` added to Authentication authorized domains
  (project `inktonermoore-dev`), so staff login will work there.
- **Phase 3, shared core** (`shared/design/`): `schema.ts` (zod, the whole Design
  model), `codes.ts` (codes, aliases, `/d/` lookups), `fonts.ts` (7 families),
  `qr.ts` (compact SVG via `uqr`), `render.ts` (Design -> HTML/CSS strings with `%`
  and `cqw`, public document, print document, neutral not-available page). Fonts:
  20 latin woff2 files in `public/design-fonts/` (440 KB, OFL).
- **Vitest** added (`yarn test`); `CLAUDE.md` updated.
- **Phase 4, worker module, first cut** (`proxy/src/designs/`, wired at the top of
  `worker.js` behind `env.DESIGNS`): ID tokens verified with cached Google keys,
  PIN every time (service binding to the shared worker's `/manager/unlock`, or a
  direct hash check when `PIN_PEPPER` is set), wrong-PIN limiter (5 per 10 min per
  IP; memory + Cache API, never KV), assets, publish, alias, replace, delete, import,
  `GET /d`, `GET /d/<code>/qr.svg`, `GET /a`. `wrangler deploy --dry-run --env dev`
  bundles it (248 KB raw, 56 KB gzipped). **Not deployed.**

### Review (Codex, 2026-12-05) and what was done about it

Fixed in this session: render before any write in publish and replace (a design that
cannot render never goes live and never archives the old one); no KV write from the
public fallback (a deleted page cannot come back); doc id must equal `id` and `code`;
publish and replace clear a stray `alias`; alias changes re-render the page so its own
QR follows; aliases that would parse as a code (`ab-cdefgh`) are refused; identical
QRs encode once per render and a too-long QR renders empty instead of throwing; QR
urls capped at 1,000; a PIN try is reserved before the check and refunded when right;
safe integers only to Firestore; control characters stripped from SVG titles.

Still open, for the next session:
- **One PIN budget for everything.** The shared worker's `/manager/unlock` and
  `/manager/set-pin` have no limiter, so a signed-in caller can guess the PIN there
  without touching the Designs counter; per-IP counts also reset per colo and per IP.
  Fix: a strongly consistent counter (a Durable Object on the free plan, keyed by
  project) used by both workers. Touches the shared (prod) worker, so it needs Parsa.
- **Alias ownership in Firestore.** Claim slugs with a `designAliases/<slug>` doc in
  the same commit as the design update (exists:false precondition), instead of the
  KV + query check, which two managers could race.
- **Sign-up must be off** in both Firebase projects (Authentication -> Settings ->
  User actions -> untick "Enable create (sign-up)"). Otherwise anyone can create an
  account through the public API and pass every `request.auth != null` rule, in the
  existing app too. **Checked 2026-12-05: sign-up is ON in DEV** (`disabledUserSignup`
  false). Prod was not checked (prod is off-limits here); if it is on there too, any
  stranger can read staff collections on the live site. Separate, urgent, Parsa's call.
- **QR budget.** Cap the number of distinct QR targets per design (e.g. 12) and
  measure publish CPU on the deployed worker.
- **workers.dev phase.** Before the dev routes exist, set `PUBLIC_BASE` to the
  workers.dev URL so publish responses and QRs point somewhere that answers.

### Not done yet

- The dev worker is not deployed and has no KV namespace (waiting on Parsa, below).
- Phases 5 to 9: the staff UI (library, new-design flow, editor, publish stamp,
  replace and delete flows), seed templates, lazy routes, performance and
  accessibility passes, `SCHEMA.md` and `HARNESS.md`.

## Session 1, part 2 (2026-12-05, after Parsa's yes)

- **dev.inktonermoore.ca is live**: Parsa added the CNAME; the Pages domain is
  active; noindex header, meta and disallow-all robots.txt verified on it.
- **Dev Designs worker deployed**: `inktonermoore-ai-proxy-dev` (KV `designs-dev`
  2cf95bffbcc04168a6745ac1a6a4014c, secrets `FIREBASE_SA` = DEV SA and
  `HARNESS_KEY` = keyvault `westbrook_designs_harness_dev`). Zone routes
  `dev.inktonermoore.ca/d/*` and `/a/*` point at it (wrangler skipped them, so they
  were created through the API; they are on the zone now). Smoke-tested: neutral
  404 page with noindex and CSP, 401 without login or harness key. Not yet tested
  with a real staff login and PIN (needs the UI or a token).
- **DEV Firestore rules**: the `designs` / `deletedDesigns` block above is released
  (ruleset 52c7f71a; the previous one, 069b85c4, is the rollback).
- **DEV sign-up turned off** (`disabledUserSignup = true`).
- **Prod sign-up turned OFF** on Parsa's go (`disabledUserSignup = true`); a public
  `accounts:signUp` probe now gets `ADMIN_ONLY_OPERATION`. Nothing in V1 or V2 creates
  accounts from the browser; staff are added in the Firebase console.
- **DEV login = live login** (Parsa asked): the DEV user `inktonermooredev@gmail.com`
  (same uid) got the prod password hash through a scrypt import, so the live
  email and password work on dev.inktonermoore.ca. The old DEV password is gone.
- **Decision (Parsa, 2026-12-05): Designs ships to the main website** once the tab
  exists ("it's a different tab and we're not touching other stuff"). So when the UI
  is ready: prod KV, Designs on a prod worker env (`DESIGNS_ENV=prod`,
  `FIREBASE_SA_PROD`), routes `inktonermoore.ca/d/*` and `/a/*`, the rules block on
  prod, and the V2 staff release (move `STAFF_V2_REF` on `main`) via a PR to `main`.

## Waiting on Parsa

1. **DNS for dev.inktonermoore.ca** (Cloudflare, zone inktonermoore.ca, DNS):
   add `CNAME dev -> ink-toner-moore.pages.dev`, Proxied (orange cloud). Or give the
   `westbrook_cloudflare_dev` token "Zone DNS: Edit" on inktonermoore.ca and the next
   session adds it. Pages turns the domain active by itself a few minutes later.
2. **Dev Designs worker**, all free and dev only. With a yes, the next session runs:
   ```sh
   export CLOUDFLARE_ACCOUNT_ID=73a4f935ed801ea9299664d719bb9180
   cd proxy
   keyvault run westbrook_cloudflare_dev -- npx --no-install wrangler kv namespace create designs-dev
   #   -> put the id in wrangler.toml [[env.dev.kv_namespaces]]
   keyvault run westbrook_firebase_dev westbrook_cloudflare_dev -- sh -c 'printf %s "$FIREBASE_SA_DEV" | npx --no-install wrangler secret put FIREBASE_SA --env dev'
   openssl rand -base64 32 | keyvault set westbrook_designs_harness_dev   # then the same pipe into: wrangler secret put HARNESS_KEY --env dev
   keyvault run westbrook_cloudflare_dev -- npx --no-install wrangler deploy --env dev
   ```
   then uncomment the two `dev.inktonermoore.ca/d/*` and `/a/*` routes and deploy
   again (needs the DNS record from step 1 first).
3. **Firestore rules on DEV** (`inktonermoore-dev`, console -> Firestore -> Rules),
   added inside `match /databases/{database}/documents`:
   ```
   match /designs/{code} {
     allow read: if request.auth != null;
     allow create: if request.auth != null
       && request.resource.data.code == code
       && request.resource.data.status == 'draft'
       && !('alias' in request.resource.data)
       && !('publishedAt' in request.resource.data);
     allow update: if request.auth != null
       && resource.data.status == 'draft'
       && request.resource.data.status == 'draft'
       && request.resource.data.code == resource.data.code
       && !('alias' in request.resource.data)
       && !('publishedAt' in request.resource.data);
     allow delete: if request.auth != null && resource.data.status == 'draft';
   }
   match /deletedDesigns/{code} {
     allow read: if request.auth != null;
     allow create: if request.auth != null && request.resource.data.status == 'draft';
   }
   ```
   The worker's service account is not bound by rules, so it alone can publish,
   archive published designs and change aliases. Mirror on prod only when Designs goes
   to prod.
4. **PIN pepper (optional)**: if `PIN_PEPPER` is saved somewhere, the dev worker can
   check the PIN hash directly instead of calling the shared worker.
5. **Prod** (later, only on Parsa's go): prod KV namespace, Designs on the prod worker,
   routes `inktonermoore.ca/d/*` and `/a/*`, prod rules, prod `HARNESS_KEY`, and the
   `main` merge that ships `public/design-fonts/`.

## Testing

- `corepack yarn test` (Vitest), `corepack yarn build`, and lint on changed files:
  `corepack yarn eslint <paths>` (the repo baseline already fails on old files).
- Worker bundle check: `cd proxy && npx --no-install wrangler deploy --dry-run --env dev --outdir /tmp/itm-wr`.
- Staging: `https://dev.inktonermoore.ca` once DNS is in (until then
  `https://ink-toner-moore.pages.dev`), DEV Firebase, staff login required.

## Next session

Start: Phase 5. In `/home/user/Programming/InkTonerMoore/westbrook-designs` (branch `designs-phase1`, draft PR #28 into `dev`), read this file and `docs/designs/PLAN.md`; dev infra is all live (dev.inktonermoore.ca, dev worker + routes, DEV rules), so build Phase 5: the lazy `/staff/designs` library, new-design flow, QR, scan or type a code (staff app env vars `VITE_DESIGNS_API_URL=https://dev.inktonermoore.ca/d/_api` and `VITE_DESIGNS_PUBLIC_BASE=https://dev.inktonermoore.ca` on the staging Pages project), per the spec in `~/Downloads/Designs feature - build prompt.md`; then smoke-test publish end to end on dev.inktonermoore.ca. Designs ships to the main website when the UI is done (Parsa's decision, see above).
