# Deployment & DNS Plan — `teamlyfe-main` (`teamlyfe.net`)

> **Status: RELEASE CANDIDATE (DRAFT PR #1) — COORDINATED CUTOVER REQUIRES `Ganjarider/lyfe-line` PR #50 FIRST.**
> Do not deploy `teamlyfe-main` with the updated `LYFE_LINE` service binding until `lyfe-line` PR #50 is merged and live in production.

## 1. Cost & Services Required

- **Zero paid add-ons required.** Static assets served from `./public` via the `ASSETS` binding on Cloudflare Worker `teamlyfe-main`.
- **Zero data bindings or secrets** in `teamlyfe-main`: no database, no R2 bucket, no KV/D1/Durable Objects, no Stripe billing, no third-party form backend.
- **Public contact address:** `dogma1235@gmail.com` across all public pages and the `mailto:` draft composer until corporate email MX records are configured on `teamlyfe.net`.

## 2. Repository & Deployment Configuration

- **Repository:** `Ganjarider/teamlyfe-main` (public, default branch `main`, feature branch `feat/unify-lyfe-line-prefix`)
- **CI:** `.github/workflows/ci.yml` (`npm run check`, `npm test`, Node 22)
- **Production deployment trigger:** Manual (`npx wrangler deploy` — **no** Workers Builds auto-deploy configured on `main`).
- **Staging Worker:** `teamlyfe-main-staging` (`https://teamlyfe-main-staging.dogma1235.workers.dev`) deployed via `npx wrangler deploy --env staging`.

## 3. Cloudflare Worker Configuration (`wrangler.jsonc`)

File: [`wrangler.jsonc`](../wrangler.jsonc)

- **Worker name:** `teamlyfe-main` (staging: `teamlyfe-main-staging`)
- **Entrypoint:** `src/index.js`
- **Assets directory:** `./public` (`binding: "ASSETS"`, `run_worker_first: true`, `not_found_handling: "404-page"`)
- **Service Binding:**
  - Production: `env.LYFE_LINE` → Worker `lyfe-line`
  - Staging: `env.LYFE_LINE` → Worker `lyfe-line-staging`
- **Non-secret vars (production):**
  - `SITE_ORIGIN`: `"https://teamlyfe.net"`
  - `ARTIST_PORTAL_URL`: `"https://teamlyfe.net/lyfe-line/login"`
  - `ADMIN_PORTAL_URL`: `"https://teamlyfe.net/lyfe-line/admin"`
- **Secrets required:** None

Dry-run & deploy commands:

```bash
# Verification (safe anytime)
npx wrangler deploy --dry-run
npx wrangler deploy --env staging --dry-run

# Staging deploy
npx wrangler deploy --env staging

# Production deploy (ONLY AFTER PR #50 is merged & deployed to `lyfe-line`)
npx wrangler deploy
```

## 4. Custom Domains & DNS Architecture

Custom domains are managed independently in Cloudflare Workers Custom Domains (`routes` remain intentionally commented out in `wrangler.jsonc`):

| Hostname / Route | Target / Worker | Role |
| --- | --- | --- |
| `teamlyfe.net` | `teamlyfe-main` (Custom Domain) | Corporate website + `/lyfe-line/*` proxy via `env.LYFE_LINE` |
| `www.teamlyfe.net` | `teamlyfe-main` (Custom Domain) | Corporate website alias / redirect |
| `teamlyfe.net/lyfe-line` | `teamlyfe-main` (`301` → `/lyfe-line/`) | Canonical redirect to unified LYFE-Line storefront |
| `teamlyfe.net/lyfe-line/*` | `lyfe-line` (via `env.LYFE_LINE`) | Unified distribution storefront, legal pages, auth, portals & `/api/*` |
| `lyfe-line.teamlyfe.net` | `lyfe-line` Worker | Direct standalone LYFE-Line host (preserved for Auth callback compatibility & rollback) |
| All MX / TXT / SPF / DKIM records | DNS / future corporate email | **DO NOT MODIFY** during this release |

## 5. Coordinated Release Order

1. **Pre-merge gate (owner):** Disconnect Git integration on legacy Cloudflare Pages project `lyfe-line` (without deleting the project) so merging `main` does not publish repo source files to `lyfe-line.pages.dev`.
2. **Merge & deploy `Ganjarider/lyfe-line` PR #50 → `main` first.**
   - Cloudflare Workers Builds auto-deploys production Worker `lyfe-line` on push to `main`.
   - Confirm `https://lyfe-line.teamlyfe.net/api/health`, `/api/public-config`, `/api/subscription-plans`, and `POST /api/webhooks/stripe` (`503 WEBHOOK_DISABLED`).
3. **Merge `Ganjarider/teamlyfe-main` PR #1 → `main` second.**
   - Run `npx wrangler deploy` for `teamlyfe-main` (with explicit owner approval).
4. **Post-cutover verification:**
   - Verify `https://teamlyfe.net/`, `/api/health`, `/sitemap.xml`, `/robots.txt`, and `https://teamlyfe.net/nope` (`404`).
   - Verify `https://teamlyfe.net/lyfe-line` (`301` → `/lyfe-line/`), `/lyfe-line/`, `/lyfe-line/login`, `/lyfe-line/register`, `/lyfe-line/forgot-password`, `/lyfe-line/privacy`, `/lyfe-line/terms`, `/lyfe-line/admin`, and `/lyfe-line/api/health`.
   - Verify source files (`/package.json`, `/src/index.js`, `/wrangler.jsonc`, `/lyfe-line/package.json`, `/lyfe-line/src/index.js`) return `404`.
   - Confirm `teamlyfe.net` and `lyfe-line.teamlyfe.net` retain valid HTTPS, HSTS, and CSP headers.

## 6. Rollback Plan

- **Current untouched production baseline (rollback targets):**
  - `teamlyfe-main`: **`7d3d0601-ce95-4147-b177-86ee3513e4ab`** (`2027-01-01T09:52:18Z`)
  - `lyfe-line`: **`5ba15cd3-0eb8-4e4f-afb0-0484c2ab71d7`** (`2027-01-01T10:44:41Z`)
- **Immediate rollback commands (Cloudflare Wrangler / Dashboard):**
  ```bash
  # Roll back teamlyfe-main first (restores pre-service-binding corporate site)
  npx wrangler rollback 7d3d0601-ce95-4147-b177-86ee3513e4ab --name teamlyfe-main

  # Roll back lyfe-line if needed
  npx wrangler rollback 5ba15cd3-0eb8-4e4f-afb0-0484c2ab71d7 --name lyfe-line
  ```
- Rolling back `teamlyfe-main` leaves `lyfe-line.teamlyfe.net`, Supabase, and R2 untouched.

## 7. Unified `/lyfe-line/*` Architecture Notes

`Ganjarider/lyfe-line` supports mounted `/lyfe-line/*` subpath hosting via its Worker-side path rewriting and `public/assets/js/app-base.js`, allowing `teamlyfe-main` to proxy `/lyfe-line/*` seamlessly over Cloudflare's internal zero-egress Service Binding (`env.LYFE_LINE`) while keeping `teamlyfe-main` and `lyfe-line` strictly isolated across repositories, deployments, secrets, and data bindings. Production Supabase Auth `uri_allow_list` already preserves all 3 standalone callback URLs and includes all 5 unified `https://teamlyfe.net/lyfe-line/*` callback URLs.

