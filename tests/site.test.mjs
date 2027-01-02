import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "../src/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};

const ROUTES = [
  { route: "/", file: "index.html" },
  { route: "/lyfe-line", file: "lyfe-line.html" },
  { route: "/productions", file: "productions.html" },
  { route: "/artists", file: "artists.html" },
  { route: "/playhouse", file: "playhouse.html" },
  { route: "/give-back", file: "give-back.html" },
  { route: "/about", file: "about.html" },
  { route: "/contact", file: "contact.html" },
  { route: "/privacy", file: "privacy.html" },
  { route: "/terms", file: "terms.html" }
];

function createMockEnv() {
  return {
    ASSETS: {
      async fetch(request) {
        const url = new URL(request.url);
        let rel = decodeURIComponent(url.pathname);
        if (rel === "/") rel = "/index.html";
        const filePath = path.join(PUBLIC_DIR, rel.replace(/^\/+/, ""));
        if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          return new Response("Not Found", { status: 404 });
        }
        const ext = path.extname(filePath).toLowerCase();
        const body = fs.readFileSync(filePath);
        return new Response(body, {
          status: 200,
          headers: { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" }
        });
      }
    }
  };
}

function assertSecurityHeaders(res, { expectHsts = true } = {}) {
  const csp = res.headers.get("Content-Security-Policy") || "";
  assert.ok(csp.includes("script-src 'self'"), "CSP must lock script-src to 'self'");
  assert.ok(!csp.includes("'unsafe-inline'"), "CSP must not allow 'unsafe-inline'");
  assert.ok(csp.includes("frame-ancestors 'none'"), "CSP must block framing");
  assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(res.headers.get("X-Frame-Options"), "DENY");
  assert.equal(res.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  if (expectHsts) {
    assert.ok((res.headers.get("Strict-Transport-Security") || "").includes("max-age=31536000"));
  }
}

test("all 10 corporate routes return 200 with strict security headers and valid SEO tags", async () => {
  const env = createMockEnv();
  for (const { route } of ROUTES) {
    const res = await worker.fetch(new Request(`https://teamlyfe.net${route}`), env);
    assert.equal(res.status, 200, `Expected 200 for ${route}`);
    assertSecurityHeaders(res);
    const html = await res.text();
    assert.match(html, /<title>[^<]+<\/title>/i, `${route} missing <title>`);
    assert.match(html, /<meta name="description" content="[^"]+"/i, `${route} missing meta description`);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://teamlyfe\\.net${route === "/" ? "/" : route}">`, "i"), `${route} canonical mismatch`);
    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
    assert.equal(h1Count, 1, `${route} must have exactly one <h1>, got ${h1Count}`);
    assert.ok(html.includes('href="/lyfe-line/login"'), `${route} missing Artist Portal link`);
    assert.ok(html.includes('href="/lyfe-line/admin"'), `${route} missing Admin Console link`);
    assert.ok(html.includes("GIVE BACK") && html.includes("GAME ON") && html.includes("GIVE LIFE"), `${route} missing company tagline`);
    const navMatch = html.match(/<nav class="desktop-nav"[^>]*>([\s\S]*?)<\/nav>/i);
    assert.ok(navMatch, `${route} missing desktop-nav`);
    if (route === "/") {
      for (const [href, label] of [
        ["#productions", "Productions"],
        ["#lyfe-line", "LYFE-Line"],
        ["#playhouse", "Playhouse"],
        ["#give-back", "Give Back"]
      ]) {
        assert.ok(
          navMatch[1].includes(`href="${href}"`) && navMatch[1].includes(`>${label}</a>`),
          `/ desktop-nav missing ${label} (${href})`
        );
      }
      assert.ok(html.includes('href="/lyfe-line/"'), "/ missing Launch LYFE-Line link");
      for (const asset of [
        "/assets/brand/team-lyfe-seal.webp",
        "/assets/brand/team-lyfe-hero-banner.webp",
        "/assets/brand/lyfe-line-logo-full.webp",
        "/assets/brand/team-lyfe-beam-ai-is-here.webp"
      ]) {
        assert.ok(html.includes(asset), `/ missing official brand asset ${asset}`);
      }
      assert.ok(html.includes('id="ai-is-here"'), "/ missing BEAM spotlight section");
      assert.ok(html.includes('id="privacyModal"'), "/ missing privacy modal");
      assert.ok(html.includes('id="termsModal"'), "/ missing terms modal");
    } else {
      const expectedNav = [
        ["/", "Home"],
        ["/lyfe-line/", "LYFE-Line"],
        ["/productions", "Productions"],
        ["/artists", "Artists"],
        ["/playhouse", "Playhouse"],
        ["/give-back", "Give Back"],
        ["/about", "About"],
        ["/contact", "Contact"]
      ];
      for (const [href, label] of expectedNav) {
        assert.ok(
          navMatch[1].includes(`href="${href}"`) && navMatch[1].includes(`>${label}</a>`),
          `${route} desktop-nav missing ${label} (${href})`
        );
      }
    }
    if (route === "/lyfe-line") {
      assert.ok(html.includes('href="/lyfe-line/login"'), "/lyfe-line missing direct Artist Sign In link");
    }
  }
});

test("trailing-slash and direct .html routes 301-redirect to canonical clean URLs", async () => {
  const env = createMockEnv();
  for (const { route, file } of ROUTES) {
    if (route === "/") continue;
    const slashRes = await worker.fetch(new Request(`https://teamlyfe.net${route}/`), env);
    assert.equal(slashRes.status, 301, `Expected 301 for ${route}/`);
    assert.equal(slashRes.headers.get("Location"), `https://teamlyfe.net${route}`);
    assertSecurityHeaders(slashRes);

    const htmlRes = await worker.fetch(new Request(`https://teamlyfe.net/${file}`), env);
    assert.equal(htmlRes.status, 301, `Expected 301 for /${file}`);
    assert.equal(htmlRes.headers.get("Location"), `https://teamlyfe.net${route}`);
    assertSecurityHeaders(htmlRes);
  }
});

test("/api/health, /robots.txt, /sitemap.xml, branded 404, and 405 enforcement", async () => {
  const env = createMockEnv();

  const healthRes = await worker.fetch(new Request("https://teamlyfe.net/api/health"), env);
  assert.equal(healthRes.status, 200);
  assertSecurityHeaders(healthRes);
  const health = await healthRes.json();
  assert.equal(health.status, "online");
  assert.equal(health.service, "teamlyfe-main");
  assert.equal(health.domain, "teamlyfe.net");

  const robotsRes = await worker.fetch(new Request("https://teamlyfe.net/robots.txt"), env);
  assert.equal(robotsRes.status, 200);
  assert.ok((await robotsRes.text()).includes("https://teamlyfe.net/sitemap.xml"));

  const sitemapRes = await worker.fetch(new Request("https://teamlyfe.net/sitemap.xml"), env);
  assert.equal(sitemapRes.status, 200);
  const sitemap = await sitemapRes.text();
  for (const { route } of ROUTES) {
    const expected = route === "/lyfe-line" ? "/lyfe-line/" : route;
    assert.ok(sitemap.includes(`<loc>https://teamlyfe.net${expected}</loc>`), `sitemap missing ${expected}`);
  }

  const notFoundRes = await worker.fetch(new Request("https://teamlyfe.net/no-such-page"), env);
  assert.equal(notFoundRes.status, 404);
  assertSecurityHeaders(notFoundRes);
  const notFoundHtml = await notFoundRes.text();
  assert.ok(notFoundHtml.includes("404") && notFoundHtml.includes("Return Home"));

  const headRes = await worker.fetch(new Request("https://teamlyfe.net/lyfe-line", { method: "HEAD" }), env);
  assert.equal(headRes.status, 200);
  assert.equal(await headRes.text(), "");

  const postRes = await worker.fetch(new Request("https://teamlyfe.net/api/health", { method: "POST" }), env);
  assert.equal(postRes.status, 405);
  assertSecurityHeaders(postRes);

  const postPageRes = await worker.fetch(new Request("https://teamlyfe.net/", { method: "POST" }), env);
  assert.equal(postPageRes.status, 405);
});

test("zero inline scripts/styles and zero broken local href/src references across all HTML pages", () => {
  const htmlFiles = [...ROUTES.map((r) => r.file), "404.html"];
  const knownRoutes = new Set([
    ...ROUTES.map((r) => r.route),
    "/lyfe-line/",
    "/lyfe-line/login",
    "/lyfe-line/admin",
    "/lyfe-line/privacy",
    "/lyfe-line/terms"
  ]);

  for (const file of htmlFiles) {
    const html = fs.readFileSync(path.join(PUBLIC_DIR, file), "utf8");
    // No inline <script> bodies
    const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    assert.ok(scriptTags.length >= 1, `${file} missing external site.js`);
    for (const [, attrs, body] of scriptTags) {
      assert.match(attrs, /\bsrc=["']\/assets\/js\/site\.js["']/i, `${file} unexpected script src: ${attrs}`);
      assert.equal(body.trim(), "", `${file} contains inline script body`);
    }
    // No inline style attributes or <style> blocks
    assert.doesNotMatch(html, /\sstyle=["']/i, `${file} contains inline style attribute`);
    assert.doesNotMatch(html, /<style\b/i, `${file} contains inline <style> tag`);
    assert.doesNotMatch(html, /\son[a-z]+=["']/i, `${file} contains inline event handler`);

    // Verify all internal href and src attributes resolve
    for (const [, rawRef] of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
      if (/^(?:https?:|mailto:|#)/i.test(rawRef)) continue;
      const cleanRef = rawRef.split("#")[0].split("?")[0];
      if (!cleanRef) continue;
      if (knownRoutes.has(cleanRef)) continue;
      const assetPath = path.join(PUBLIC_DIR, cleanRef.replace(/^\/+/, ""));
      assert.ok(fs.existsSync(assetPath), `${file} references missing local path: ${rawRef}`);
    }
  }
});

test("business rules and copy compliance guards", () => {
  const allHtml = [...ROUTES.map((r) => r.file), "404.html"]
    .map((f) => fs.readFileSync(path.join(PUBLIC_DIR, f), "utf8"))
    .join("\n");

  const lyfeLine = fs.readFileSync(path.join(PUBLIC_DIR, "lyfe-line.html"), "utf8");
  const giveBack = fs.readFileSync(path.join(PUBLIC_DIR, "give-back.html"), "utf8");
  const privacy = fs.readFileSync(path.join(PUBLIC_DIR, "privacy.html"), "utf8");
  const terms = fs.readFileSync(path.join(PUBLIC_DIR, "terms.html"), "utf8");

  // Forbidden stale strings
  assert.doesNotMatch(allHtml, /70\s*\/\s*30|South Bend|GIVE GAME ON/i);
  assert.doesNotMatch(allHtml, /guaranteed delivery/i);

  // Exact LYFE-Line distribution, pricing, Founding 20, Co-Lab, and status facts
  assert.ok(lyfeLine.includes("450+ Global Distribution Platforms"));
  assert.ok(lyfeLine.includes("7-day release window"));
  assert.ok(lyfeLine.includes("Four Pillars of Human Authorship"));
  for (const dsp of ["spotify", "apple-music", "youtube-music", "pandora", "iheartradio", "amazon-music", "tiktok", "deezer"]) {
    assert.ok(lyfeLine.includes(`/assets/brand/dsp/${dsp}.svg`), `Missing DSP logo ${dsp}`);
  }
  for (const price of ["$19.99", "$17.99", "$39.99", "$34.99", "$79.99", "$69.99"]) {
    assert.ok(lyfeLine.includes(price), `Missing approved price ${price}`);
  }
  assert.ok(lyfeLine.includes("100% Artist Share / 0% Team LYFE"));
  assert.ok(lyfeLine.includes("85% Artist / 15% Team LYFE"));
  assert.ok(lyfeLine.includes("90% Artist / 10% Team LYFE"));
  assert.ok(lyfeLine.includes("92% Artist / 8% Team LYFE"));
  assert.ok(lyfeLine.includes("$0 net label share"));
  assert.ok(lyfeLine.includes("$30 per track"));
  assert.match(lyfeLine, /10%[\s\S]{0,15}90% Artist Share/i);
  assert.match(allHtml, /MUSIC\. PURPOSE\. COMMUNITY\. FOREVER\./i);
  assert.ok(lyfeLine.includes("1099 / W-8BEN"));
  assert.match(lyfeLine, /Stripe checkout is intentionally\s+disabled/i);
  assert.match(lyfeLine, /Legacy Lock[\s\S]{0,40}not[\s\S]{0,50}active/i);
  assert.doesNotMatch(lyfeLine, /Separate Programs/i);
  assert.doesNotMatch(lyfeLine, /Neither Founding 20 nor Co-Lab/i);
  assert.doesNotMatch(lyfeLine, /Founding 20 is a separate 20-seat/i);
  assert.doesNotMatch(lyfeLine, /<h3>Founding 20<\/h3>/);

  // Give Back accuracy
  assert.ok(giveBack.includes("2% of net label share") || giveBack.includes("2% of that net label share"));
  assert.ok(giveBack.includes("Extra Life") && giveBack.includes("Children"));
  assert.ok(giveBack.includes("$0 net label share"));

  // Corporate legal scope separation
  assert.ok(privacy.includes("https://teamlyfe.net/lyfe-line/privacy"));
  assert.ok(terms.includes("https://teamlyfe.net/lyfe-line/terms"));
  assert.ok(terms.includes("State of\n          Indiana") || /State of\s+Indiana/i.test(terms));
  assert.ok(/Legacy Lock.*not currently an active/i.test(terms));

  // Legacy Lock availability & non-requirement compliance across corporate site
  const home = fs.readFileSync(path.join(PUBLIC_DIR, "index.html"), "utf8");
  assert.doesNotMatch(home, /Legacy Lock<\/strong>\s+protection/i);
  assert.match(home, /fully usable without Legacy Lock/i);
  assert.match(home, /not currently available or activated/i);
  assert.match(home, /formal reconciliation and owner authorization/i);
  assert.match(lyfeLine, /fully usable without\s+<em>Legacy Lock<\/em>/i);
  assert.match(lyfeLine, /not currently available or\s+active/i);
  assert.match(lyfeLine, /formal reconciliation and owner authorization/i);
  assert.match(terms, /not available or activated/i);
  assert.match(terms, /formal reconciliation and\s+owner authorization/i);
});

test("wrangler.jsonc configures production and staging LYFE_LINE service bindings without direct data bindings or active routes", () => {
  const raw = fs.readFileSync(path.join(ROOT, "wrangler.jsonc"), "utf8");
  assert.match(raw, /"name"\s*:\s*"teamlyfe-main"/);
  assert.doesNotMatch(raw, /supabase|r2_buckets|d1_databases|kv_namespaces|STRIPE/i);
  // Active routes must remain commented out (custom domains managed independently)
  assert.doesNotMatch(raw, /^\s*"routes"\s*:/m);
  const parsed = JSON.parse(raw.replace(/^\s*\/\/.*$/gm, ""));
  assert.deepEqual(parsed.services, [{ binding: "LYFE_LINE", service: "lyfe-line" }]);
  assert.deepEqual(parsed.env?.staging?.services, [{ binding: "LYFE_LINE", service: "lyfe-line-staging" }]);
  assert.equal(parsed.vars?.ARTIST_PORTAL_URL, "https://teamlyfe.net/lyfe-line/login");
  assert.equal(parsed.vars?.ADMIN_PORTAL_URL, "https://teamlyfe.net/lyfe-line/admin");
});

test("env.LYFE_LINE Service Binding forwards /lyfe-line/ requests including auth, legal, portals, health, and POST while preserving corporate routes", async () => {
  const forwarded = [];
  const env = {
    ...createMockEnv(),
    LYFE_LINE: {
      async fetch(req) {
        const u = new URL(req.url);
        forwarded.push({ method: req.method, path: u.pathname + u.search });
        return new Response(`proxied:${req.method}:${u.pathname}`, {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "X-Proxied-By": "lyfe-line-mock"
          }
        });
      }
    }
  };

  const bareRes = await worker.fetch(new Request("https://teamlyfe.net/lyfe-line?src=nav"), env);
  assert.equal(bareRes.status, 301);
  assert.equal(bareRes.headers.get("Location"), "https://teamlyfe.net/lyfe-line/?src=nav");
  assert.equal(forwarded.length, 0);

  for (const p of [
    "/lyfe-line/",
    "/lyfe-line/login",
    "/lyfe-line/register",
    "/lyfe-line/forgot-password",
    "/lyfe-line/privacy",
    "/lyfe-line/terms",
    "/lyfe-line/artist",
    "/lyfe-line/admin",
    "/lyfe-line/api/health"
  ]) {
    const res = await worker.fetch(new Request(`https://teamlyfe.net${p}`), env);
    assert.equal(res.status, 200, `Expected 200 for ${p}`);
    assert.equal(await res.text(), `proxied:GET:${p}`);
    assert.equal(res.headers.get("X-Proxied-By"), "lyfe-line-mock");
  }

  const postRes = await worker.fetch(
    new Request("https://teamlyfe.net/lyfe-line/api/artist-interest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ test: true })
    }),
    env
  );
  assert.equal(postRes.status, 200);
  assert.equal(await postRes.text(), "proxied:POST:/lyfe-line/api/artist-interest");

  // Non-/lyfe-line routes remain strictly corporate (405 on POST, strict CSP)
  const corpPost = await worker.fetch(new Request("https://teamlyfe.net/about", { method: "POST" }), env);
  assert.equal(corpPost.status, 405);
  assertSecurityHeaders(corpPost);
});

test("GitHub Actions CI workflow is present and enforces check, test, and strict-CSP copy guards", () => {
  const ciPath = path.join(ROOT, ".github/workflows/ci.yml");
  assert.ok(fs.existsSync(ciPath), ".github/workflows/ci.yml must exist");
  const ci = fs.readFileSync(ciPath, "utf8");
  assert.match(ci, /npm run check/);
  assert.match(ci, /npm test/);
  assert.match(ci, /node-version:\s*["']?22["']?/);
  assert.match(ci, /feat\/unify-lyfe-line-prefix/);
});

test("public pages use portal paths and approved contact mailboxes (no dead portal hosts)", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const dir = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "public");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".html"));
  for (const f of files) {
    const html = fs.readFileSync(path.join(dir, f), "utf8");
    assert.doesNotMatch(html, /artists\.teamlyfe\.net|admin\.teamlyfe\.net/, `${f} references a dead portal host`);
  }
  for (const f of files.filter((n) => !["privacy.html", "terms.html", "index.html"].includes(n))) {
    const html = fs.readFileSync(path.join(dir, f), "utf8");
    assert.doesNotMatch(html, /dogma1235@gmail\.com/, `${f} exposes the personal mailbox`);
  }
  const js = fs.readFileSync(path.join(dir, "assets/js/site.js"), "utf8");
  assert.match(js, /info@teamlyfe\.net/);
  assert.match(js, /artists@teamlyfe\.net/);
  assert.doesNotMatch(js, /dogma1235@gmail\.com/);
  const sm = fs.readFileSync(path.join(dir, "sitemap.xml"), "utf8");
  assert.ok(sm.includes("https://teamlyfe.net/lyfe-line/privacy") && sm.includes("https://teamlyfe.net/lyfe-line/terms"));
});
