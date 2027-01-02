// Team LYFE Productions LLC — Corporate Website Worker (teamlyfe-main)
// Independent from LYFE-Line Music Distribution workers, databases, and buckets.

const PAGE_ROUTES = Object.freeze({
  "/": "/index.html",
  "/lyfe-line": "/lyfe-line.html",
  "/productions": "/productions.html",
  "/artists": "/artists.html",
  "/playhouse": "/playhouse.html",
  "/give-back": "/give-back.html",
  "/about": "/about.html",
  "/contact": "/contact.html",
  "/privacy": "/privacy.html",
  "/terms": "/terms.html"
});

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "worker-src 'none'",
  "base-uri 'self'",
  "form-action 'self' mailto:"
].join("; ");

function applySecurityHeaders(response, isHttps) {
  const headers = new Headers(response.headers);
  headers.set("Content-Security-Policy", CSP_POLICY);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isHttps) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function normalizePath(pathname) {
  if (!pathname || pathname === "/") return "/";
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;
}

async function fetchBrandedNotFound(request, env, isHttps) {
  const notFoundUrl = new URL("/404.html", request.url);
  const assetResp = await env.ASSETS.fetch(new Request(notFoundUrl.toString(), { method: "GET" }));
  const headers = new Headers(assetResp.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return applySecurityHeaders(
    new Response(request.method === "HEAD" ? null : assetResp.body, {
      status: 404,
      headers
    }),
    isHttps
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isHttps = url.protocol === "https:";
    const method = request.method.toUpperCase();

    // When bound via Cloudflare Service Binding, proxy /lyfe-line/ directly to the
    // existing LYFE-Line Worker (preserving methods, streaming bodies, headers, and CSP).
    if (env?.LYFE_LINE && (url.pathname === "/lyfe-line" || url.pathname.startsWith("/lyfe-line/"))) {
      if (url.pathname === "/lyfe-line" && (method === "GET" || method === "HEAD")) {
        return applySecurityHeaders(
          Response.redirect(new URL(`/lyfe-line/${url.search}`, url.origin).toString(), 301),
          isHttps
        );
      }
      return env.LYFE_LINE.fetch(request);
    }

    if (url.pathname === "/api/health") {
      if (method !== "GET" && method !== "HEAD") {
        return applySecurityHeaders(
          Response.json({ error: "Method not allowed" }, { status: 405, headers: { "Cache-Control": "no-store" } }),
          isHttps
        );
      }
      return applySecurityHeaders(
        Response.json(
          {
            status: "online",
            company: "Team LYFE Productions LLC",
            service: "teamlyfe-main",
            domain: "teamlyfe.net",
            tagline: "GIVE BACK • GAME ON • GIVE LIFE"
          },
          { status: 200, headers: { "Cache-Control": "no-store" } }
        ),
        isHttps
      );
    }

    if (method !== "GET" && method !== "HEAD") {
      return applySecurityHeaders(
        Response.json({ error: "Method not allowed" }, { status: 405, headers: { "Cache-Control": "no-store" } }),
        isHttps
      );
    }

    // Redirect trailing slashes cleanly on non-root corporate routes
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      const stripped = url.pathname.slice(0, -1);
      if (Object.prototype.hasOwnProperty.call(PAGE_ROUTES, stripped)) {
        const target = new URL(stripped + url.search, url.origin);
        return applySecurityHeaders(Response.redirect(target.toString(), 301), isHttps);
      }
    }

    const cleanPath = normalizePath(url.pathname);

    // Canonicalize direct .html requests for clean corporate routes (e.g. /about.html -> /about)
    for (const [route, file] of Object.entries(PAGE_ROUTES)) {
      if (cleanPath === file && route !== "/") {
        return applySecurityHeaders(Response.redirect(new URL(route + url.search, url.origin).toString(), 301), isHttps);
      }
    }

    if (Object.prototype.hasOwnProperty.call(PAGE_ROUTES, cleanPath)) {
      const assetUrl = new URL(PAGE_ROUTES[cleanPath], url.origin);
      const assetResp = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method }));
      if (assetResp.ok) {
        const headers = new Headers(assetResp.headers);
        headers.set("Cache-Control", "public, max-age=300");
        return applySecurityHeaders(
          new Response(method === "HEAD" ? null : assetResp.body, {
            status: 200,
            headers
          }),
          isHttps
        );
      }
    }

    // Static assets (CSS, JS, images, robots.txt, sitemap.xml, favicon.svg)
    const staticResp = await env.ASSETS.fetch(request);
    if (staticResp.status !== 404) {
      const headers = new Headers(staticResp.headers);
      if (/\.(?:webp|png|svg|css|js|ico|xml|txt)$/i.test(cleanPath)) {
        headers.set("Cache-Control", "public, max-age=3600");
      }
      return applySecurityHeaders(
        new Response(method === "HEAD" ? null : staticResp.body, {
          status: staticResp.status,
          statusText: staticResp.statusText,
          headers
        }),
        isHttps
      );
    }

    return fetchBrandedNotFound(request, env, isHttps);
  }
};
