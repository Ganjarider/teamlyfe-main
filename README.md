# Team LYFE Corporate Website (`teamlyfe-main`)

Independent static corporate website for **Team LYFE Productions LLC** (`teamlyfe.net`), built as a standalone Cloudflare Worker with static assets (`ASSETS` binding) and zero runtime dependencies.

## Isolation & Unified Service Binding Architecture

This repository holds **zero** runtime secrets, databases, or R2 buckets of its own. It connects to the isolated `Ganjarider/lyfe-line` Worker strictly via Cloudflare Service Binding (`env.LYFE_LINE`), keeping Supabase databases, R2 buckets, secrets, and Stripe configuration completely isolated inside `lyfe-line`:

- **Production binding (`wrangler.jsonc`):** `env.LYFE_LINE` → `lyfe-line`
- **Staging binding (`env.staging`):** `env.LYFE_LINE` → `lyfe-line-staging`

All `/lyfe-line/*` requests are forwarded through `env.LYFE_LINE` (`GET`/`HEAD` `/lyfe-line` → `301` `/lyfe-line/`), preserving streaming bodies, headers, and CSP:

- **Artist Portal:** `https://teamlyfe.net/lyfe-line/login` (staging: `/lyfe-line/login`)
- **Admin Console:** `https://teamlyfe.net/lyfe-line/admin` (staging: `/lyfe-line/admin`)
- **Public contact (until corporate MX is configured):** `dogma1235@gmail.com`

## Routes

| Route | File / Target | Purpose |
| --- | --- | --- |
| `/` | `public/index.html` | Corporate homepage (`© 2027`) |
| `/lyfe-line` | `301` → `/lyfe-line/` (via `env.LYFE_LINE`) | Proxies to the `lyfe-line` Worker (`public/lyfe-line.html` retained as unbound fallback/copy-tested overview) |
| `/productions` | `public/productions.html` | Label, studio, mixing/mastering & Signal Flare |
| `/artists` | `public/artists.html` | Artist onboarding overview & release specs |
| `/playhouse` | `public/playhouse.html` | Gaming, community streams & DMCA safe-harbor guide |
| `/give-back` | `public/give-back.html` | Extra Life / Children's Miracle Network Hospitals support |
| `/about` | `public/about.html` | Company mission, structure & values |
| `/contact` | `public/contact.html` | Direct contact & CSP-safe `mailto:dogma1235@gmail.com` draft composer |
| `/privacy` | `public/privacy.html` | Corporate website Privacy Policy (`teamlyfe.net` only; cross-links `/lyfe-line/privacy`) |
| `/terms` | `public/terms.html` | Corporate website Terms of Service (`teamlyfe.net` only; cross-links `/lyfe-line/terms`) |
| `/api/health` | `src/index.js` | Health check JSON endpoint |
| Fallback | `public/404.html` | Branded Midnight Emerald 404 page |

## Security Posture

- Strict Content Security Policy (`script-src 'self'`, zero `'unsafe-inline'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self' mailto:`)
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and HTTPS HSTS
- Zero inline scripts or inline `style` attributes across all corporate HTML pages
- Zero runtime dependencies, zero runtime secrets, zero cookies, zero tracking scripts, zero payment processing
- Source files (`package.json`, `src/index.js`, `wrangler.jsonc`) are never served publicly (`ASSETS` binds strictly to `./public`)

## Local Verification

```bash
npm run check
npm test
npx wrangler deploy --dry-run
npx wrangler deploy --env staging --dry-run
```

## Deployment Status

- **Production (`teamlyfe-main`):** Version `7d3d0601-ce95-4147-b177-86ee3513e4ab` is live on `https://teamlyfe.net` (**UNTOUCHED** pending coordinated PR #50 → PR #1 release).
- **Staging (`teamlyfe-main-staging`):** Deployed with `LYFE_LINE` bound to `lyfe-line-staging` at `https://teamlyfe-main-staging.dogma1235.workers.dev`.
- See [docs/DEPLOYMENT-AND-DNS-PLAN.md](docs/DEPLOYMENT-AND-DNS-PLAN.md) for the coordinated merge order, custom domains, and rollback plan.
