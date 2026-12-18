# Designs: plan

Spec: Parsa's "Designs feature - build prompt" (2026-12-05). This file records what
this build does differently from that spec and why, the open questions, and the
phase order. Status lives in `docs/designs/HANDOFF.md`.

## Open questions (work continues around them)

1. **PIN pepper.** `PIN_PEPPER` is a secret on the shared worker and is not saved on
   this laptop. The dev Designs worker checks the manager PIN by calling the shared
   worker's `/manager/unlock` over a service binding (see "Worker split"), so it does
   not need the pepper. If Parsa has the pepper saved, the dev worker can check the
   hash itself instead, which saves one RSA signature per PIN check.
2. **Firestore rules on DEV.** The `designs` / `deletedDesigns` rules below have to be
   added to the DEV project before staff can save drafts on staging. Either Parsa
   pastes them, or the next session adds them through the Rules API with the DEV
   service account (fetch the live ruleset, append, release; the old ruleset stays
   in history).
3. **Dev Cloudflare pieces.** A dev KV namespace, the dev worker
   (`inktonermoore-ai-proxy-dev`), its secrets, and the routes
   `dev.inktonermoore.ca/d/*` and `/a/*`. All free, all dev only. Waiting on a yes.
4. **Prod** (later, Parsa only): the prod KV namespace, adding Designs to the shared
   worker or a prod worker env, the routes `inktonermoore.ca/d/*` and `/a/*`, the
   prod rules, and the `HARNESS_KEY` secret.

## Where the spec and the repo disagree

| Spec says | Repo reality | What this build does |
| --- | --- | --- |
| Reuse installed `cmdk` and `vaul` | Neither is installed | Add `cmdk` (small, only in the lazy Designs chunk). No `vaul`: the touch toolbar is a bottom sheet built on the Radix Dialog already in use |
| "The current Worker trusts caller-supplied UIDs" | `proxy/src/manager.js` already verifies Firebase ID tokens (`verifiedClaims`), but fetches Google's keys on every call | Reuse `verifiedClaims`, add key caching (honour `Cache-Control: max-age`) |
| Separate dev and prod Worker environments | One worker serves both and picks the Firebase project by `Origin` | Designs runs in a separate dev script via `[env.dev]` in `proxy/wrangler.toml`, so dev deploys never touch the worker prod uses. Prod gets Designs only when Parsa approves |
| `/staff/designs/<code>` for draft QRs | On prod `/staff` is still V1; V2 lives at `/v2/staff` | The staff link base is an env var, `VITE_DESIGNS_STAFF_BASE` (default `/staff`) |
| Test on `ink-toner-moore.pages.dev` | Staging now also answers at `dev.inktonermoore.ca` | Test on `dev.inktonermoore.ca` (same Pages project, same DEV Firebase) |
| Add Vitest | `CLAUDE.md` says there is no test framework | Add Vitest and `yarn test`, and update `CLAUDE.md` in the same commit |
| Fonts on public pages | Public pages come from the worker, not from Pages | Font files live in KV as `font:<file>` and are served at `/d/_f/<file>` (an underscore can never be a code or alias), so only `/d/*` and `/a/*` need routes |

## Staging off Google (done 2026-12-05, PR #27)

`vite.noindex.ts`: Cloudflare Pages builds (`CF_PAGES=1`, only the staging project)
get a noindex meta, `X-Robots-Tag` through `_headers`, a disallow-all robots.txt and
no sitemap. Prod builds in GitHub Actions, so its output is unchanged. GA4 already
only fires on the exact host `inktonermoore.ca`. Staff pages need the login as before.

## Worker split

```
proxy/wrangler.toml
  (top level)   inktonermoore-ai-proxy       shared AI proxy + manager + analytics (unchanged)
  [env.dev]     inktonermoore-ai-proxy-dev   Designs for DEV only
                  KV  DESIGNS  -> dev namespace
                  service binding MANAGER -> inktonermoore-ai-proxy (PIN check)
                  secrets: FIREBASE_SA (DEV), HARNESS_KEY
                  vars: DESIGNS_ENV=dev, PUBLIC_BASE=https://dev.inktonermoore.ca,
                        ALLOWED_ORIGIN=https://dev.inktonermoore.ca,https://ink-toner-moore.pages.dev
                  routes: dev.inktonermoore.ca/d/*, dev.inktonermoore.ca/a/*
```

`proxy/src/designs/` is the new module. `worker.js` sends `/designs/*`, `/d/*` and
`/a/*` to it only when `env.DESIGNS` is bound, so the shared worker behaves exactly
as today until someone binds a prod namespace.

The staff app reads `VITE_DESIGNS_API_URL` (the worker URL) and
`VITE_DESIGNS_PUBLIC_BASE` (`https://dev.inktonermoore.ca` on staging,
`https://inktonermoore.ca` on prod). Without them the Designs screen still opens and
edits drafts; publish shows "Publishing is not set up here yet".

## Shared code

`shared/design/` at the repo root (outside `src`, so wrangler's esbuild can bundle
it into the worker): `schema.ts` (zod), `render.ts` (pure, no DOM, no React),
`codes.ts` (code and alias rules), `fonts.ts` (the curated font list). The client
imports them through the `@shared/*` alias. Unit tests sit next to them.

## Phases

1. Recon and this plan. (done)
2. `dev.inktonermoore.ca` live and off Google. (noindex live; domain added, waiting on the DNS record)
3. Shared schema, renderer, codes, Vitest. (done)
4. (first cut written, not deployed) Worker: token check, PIN check + rate limit, assets, publish, alias, replace,
   delete, `/d`, `/a`, `/d/:code/qr.svg`, import. Local `wrangler dev`.
5. Library, new-design flow, QR, scan or type a code. Lazy routes.
6. Editor.
7. Publish stamp, replace and delete flows behind the PIN.
8. Seed templates, the counter notice first.
9. Performance, accessibility, docs, HANDOFF, PR into `dev`.

## Baseline numbers (2026-12-05, `origin/dev` 2574b00, `yarn build`)

The staff app is one entry chunk with no lazy routes: `index-*.js` 1,884 KB raw,
533 KB gzipped, CSS 17.7 KB gzipped. Lazy staff routes should take a large bite out
of that, separately from Designs.
