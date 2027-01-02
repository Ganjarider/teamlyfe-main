# Team LYFE Corporate Website (`teamlyfe-main`)

Independent static corporate website for **Team LYFE Productions LLC** (`teamlyfe.net`), built as a standalone Cloudflare Worker with static assets (`ASSETS` binding) and zero runtime dependencies.

## Isolation From LYFE-Line

This repository is strictly separate from `Ganjarider/lyfe-line` and does **not** share:

- Cloudflare Workers (`lyfe-line`, `lyfe-line-staging`)
- Supabase databases or auth projects
- Cloudflare R2 buckets or secrets
- Stripe checkout or webhook integrations

Operational portals remain on their dedicated subdomains:

- Artist Portal: `https://teamlyfe.net/lyfe-line/login`
- Admin Console: `https://teamlyfe.net/lyfe-line/admin`

## Routes

| Route | File | Purpose |
| --- | --- | --- |
| `/` | `public/index.html` | Corporate homepage |
| `/lyfe-line` | `public/lyfe-line.html` | LYFE-Line Music Distribution plans, DSPs, Founding 20, Co-Lab |
| `/productions` | `public/productions.html` | Label, studio, mixing/mastering & Signal Flare |
| `/artists` | `public/artists.html` | Artist onboarding overview & release specs |
| `/playhouse` | `public/playhouse.html` | Gaming, community streams & DMCA safe-harbor guide |
| `/give-back` | `public/give-back.html` | Extra Life / Children's Miracle Network Hospitals support |
| `/about` | `public/about.html` | Company mission, structure & values |
| `/contact` | `public/contact.html` | Direct contact & CSP-safe `mailto:` draft composer |
| `/privacy` | `public/privacy.html` | Corporate website Privacy Policy (`teamlyfe.net` only) |
| `/terms` | `public/terms.html` | Corporate website Terms of Service (`teamlyfe.net` only) |
| `/api/health` | `src/index.js` | Health check JSON endpoint |
| Fallback | `public/404.html` | Branded Midnight Emerald 404 page |

## Security Posture

- Strict Content Security Policy (`script-src 'self'`, zero `'unsafe-inline'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self' mailto:`)
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and HTTPS HSTS
- Zero inline scripts or inline `style` attributes across all HTML pages
- Zero runtime secrets, zero cookies, zero tracking scripts, zero payment processing

## Local Verification

```bash
npm run check
npm test
npx wrangler deploy --dry-run
```

## Deployment Status

Not deployed yet. See [docs/DEPLOYMENT-AND-DNS-PLAN.md](docs/DEPLOYMENT-AND-DNS-PLAN.md) for the proposed Cloudflare Worker, custom domain, and DNS configuration pending explicit owner approval.
