# Deployment & DNS Plan — `teamlyfe-main` (`teamlyfe.net`)

> **Status: PROPOSED ONLY — DO NOT EXECUTE WITHOUT EXPLICIT OWNER APPROVAL.**
> Nothing in this plan alters the existing `lyfe-line` production Worker, `lyfe-line-staging` Worker, Supabase projects, R2 buckets, secrets, or current DNS records until approved.

## 1. Cost & Services Required

- **Zero paid add-ons required.** Static assets served through a single free-tier Cloudflare Worker (`teamlyfe-main`) using the `ASSETS` binding.
- No database, no R2 bucket, no KV/D1/Durable Objects, no Stripe billing, no third-party form backend.

## 2. Independent GitHub Repository (Pending Approval)

- Proposed repo: `Ganjarider/teamlyfe-main` (separate from `Ganjarider/lyfe-line`)
- Default branch: `main`
- Recommended Cloudflare Workers Builds connection (optional): deploy `teamlyfe-main` from `Ganjarider/teamlyfe-main` branch `main` only.

## 3. Cloudflare Worker Configuration

File: [`wrangler.jsonc`](../wrangler.jsonc)

- **Worker name:** `teamlyfe-main`
- **Entrypoint:** `src/index.js`
- **Assets directory:** `./public` (`binding: "ASSETS"`, `run_worker_first: true`, `not_found_handling: "404-page"`)
- **Non-secret vars:**
  - `SITE_ORIGIN`: `https://teamlyfe.net`
  - `ARTIST_PORTAL_URL`: `https://artists.teamlyfe.net`
  - `ADMIN_PORTAL_URL`: `https://admin.teamlyfe.net`
- **Secrets required:** None

Dry-run check (already safe to execute):

```bash
npx wrangler deploy --dry-run
```

Approved deployment command (owner approval required):

```bash
npx wrangler deploy
```

## 4. Custom Domains & DNS Isolation

When approved, uncomment `routes` in `wrangler.jsonc`:

```jsonc
"routes": [
  { "pattern": "teamlyfe.net", "custom_domain": true },
  { "pattern": "www.teamlyfe.net", "custom_domain": true }
]
```

| Hostname | Target / Owner | Action |
| --- | --- | --- |
| `teamlyfe.net` | Cloudflare Worker `teamlyfe-main` (Custom Domain) | Add after owner approval (Cloudflare auto-manages apex proxied AAAA/DNS record) |
| `www.teamlyfe.net` | Cloudflare Worker `teamlyfe-main` (Custom Domain) | Add after owner approval (optionally redirect `www` → apex via Cloudflare Redirect Rule) |
| `artists.teamlyfe.net` | Existing LYFE-Line application | **DO NOT MODIFY** — reserved for Artist Portal |
| `admin.teamlyfe.net` | Existing LYFE-Line application | **DO NOT MODIFY** — reserved for Admin Console |
| All existing MX / TXT / SPF / DKIM records | Email / domain verification | **DO NOT MODIFY** |

## 5. Pre-Cutover Checklist

1. Confirm `teamlyfe.net` zone is active in Cloudflare DNS.
2. Snapshot/export existing DNS records before adding custom domains.
3. Deploy `teamlyfe-main` to `*.workers.dev` first and run smoke checks against `/`, `/lyfe-line`, `/api/health`, `/robots.txt`, `/sitemap.xml`, and an unknown route (`/does-not-exist` → `404`).
4. Attach `teamlyfe.net` and `www.teamlyfe.net` custom domains in Cloudflare.
5. Verify HTTPS certificate issuance, HSTS header, canonical redirects (`.html` and trailing slashes → `301`), and both portal links (`https://artists.teamlyfe.net`, `https://admin.teamlyfe.net`).
6. Confirm existing `lyfe-line` and `lyfe-line-staging` Worker versions remain unchanged.

## 6. Rollback Plan

- Detach `teamlyfe.net` and `www.teamlyfe.net` custom domains from `teamlyfe-main` (or roll back the Worker version via Cloudflare Dashboard → Workers & Pages → `teamlyfe-main` → Deployments).
- Because `artists.teamlyfe.net` and `admin.teamlyfe.net` are never bound to `teamlyfe-main`, rolling back the corporate website cannot disrupt LYFE-Line operations.
