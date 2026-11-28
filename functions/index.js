/**
 * SEO Bot Gateway for Firebase Hosting
 *
 * Firebase Hosting cannot rewrite by User-Agent natively.
 * This function sits in front of /service/**, /user/**, /category/**
 * and:
 *  - Bots / social crawlers → Vercel prerender HTML (real meta + JSON-LD)
 *  - Humans → SPA index.html from Hosting (static file, no app rewrite loop)
 *
 * Also exports sitemapLiveProxy → same-domain live sitemap for GSC.
 *
 * Deploy: firebase deploy --only functions,hosting
 */

const { onRequest } = require("firebase-functions/v2/https");
const { logger } = require("firebase-functions");

const SITE_ORIGIN = process.env.SITE_ORIGIN || "https://enalink.sa";
const PRERENDER_API =
  process.env.PRERENDER_API_BASE ||
  "https://backend-marketplaces.vercel.app/api/prerender";
const SITEMAP_API =
  process.env.SITEMAP_API_BASE ||
  "https://backend-marketplaces.vercel.app/api/sitemap.xml";

/**
 * Crawler / social preview user-agents.
 * Keep aligned with common prerender-node lists (no cloaking of humans).
 */
const BOT_UA_RE =
  /googlebot|google-inspectiontool|bingbot|yandex|baiduspider|duckduckbot|facebookexternalhit|facebot|twitterbot|linkedinbot|embedly|quora link preview|pinterest|slackbot|vkshare|w3c_validator|whatsapp|telegram|discordbot|applebot|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|bytespider|ia_archiver|screaming frog|chrome-lighthouse|gtmetrix|pingdom/i;

function isBot(userAgent) {
  if (!userAgent || typeof userAgent !== "string") return false;
  return BOT_UA_RE.test(userAgent);
}

function normalizePath(req) {
  // Hosting forwards original path; prefer url/path without query for prerender key
  let path = req.path || "/";
  if (req.url) {
    try {
      const u = new URL(req.url, SITE_ORIGIN);
      path = u.pathname || path;
    } catch {
      // keep req.path
    }
  }
  if (path.length > 1 && path.endsWith("/")) {
    path = path.slice(0, -1);
  }
  return path || "/";
}

async function fetchText(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    redirect: "follow",
    headers: {
      Accept: "text/html,application/xhtml+xml",
      ...(init.headers || {}),
    },
  });
  const text = await response.text();
  return { response, text };
}

exports.seoBotGateway = onRequest(
  {
    region: "us-central1",
    memory: "256MiB",
    timeoutSeconds: 30,
    cors: false,
  },
  async (req, res) => {
    const ua = req.get("user-agent") || "";
    const path = normalizePath(req);

    res.set("Vary", "User-Agent");

    try {
      if (isBot(ua)) {
        const prerenderUrl = `${PRERENDER_API}?path=${encodeURIComponent(path)}`;
        const { response, text } = await fetchText(prerenderUrl, {
          headers: {
            "User-Agent": ua,
            "X-Forwarded-Host": "enalink.sa",
          },
        });

        res.status(response.status);
        res.set(
          "Content-Type",
          response.headers.get("content-type") || "text/html; charset=utf-8",
        );
        res.set(
          "Cache-Control",
          "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400",
        );
        return res.send(text);
      }

      // Humans: serve SPA shell (static Hosting file — not rewritten through this function)
      const { response, text } = await fetchText(`${SITE_ORIGIN}/index.html`, {
        headers: { "User-Agent": ua || "EnalahSeoGateway/1.0" },
      });

      if (!response.ok) {
        logger.error("Failed to load index.html", {
          status: response.status,
          path,
        });
        res.status(502).type("html").send("<h1>Bad Gateway</h1>");
        return;
      }

      res.status(200);
      res.set("Content-Type", "text/html; charset=utf-8");
      res.set("Cache-Control", "public, max-age=60, s-maxage=300");
      return res.send(text);
    } catch (err) {
      logger.error("seoBotGateway error", err);
      // Fail open to SPA for humans; bots get a soft error page
      if (isBot(ua)) {
        res
          .status(503)
          .type("html")
          .send("<h1>Service Temporarily Unavailable</h1>");
        return;
      }
      try {
        const { text } = await fetchText(`${SITE_ORIGIN}/index.html`);
        res.status(200).type("html").send(text);
      } catch {
        res.status(500).type("html").send("<h1>Internal Server Error</h1>");
      }
    }
  },
);

/**
 * Same-domain live sitemap for Google Search Console.
 * Proxies Vercel /api/sitemap.xml → https://enalink.sa/sitemap-live.xml
 * Falls back to Hosting static /sitemap.xml if upstream is slow/unavailable
 * (prevents GSC "Couldn't fetch").
 */
exports.sitemapLiveProxy = onRequest(
  {
    region: "us-central1",
    memory: "512MiB",
    timeoutSeconds: 120,
    cors: false,
    invoker: "public",
  },
  async (req, res) => {
    if (req.method === "OPTIONS") {
      res.status(204).send("");
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.status(405).set("Allow", "GET, HEAD").send("Method Not Allowed");
      return;
    }

    const sendXml = (body, cacheControl) => {
      res.status(200);
      res.set("Content-Type", "application/xml; charset=utf-8");
      res.set("Cache-Control", cacheControl);
      res.set("X-Content-Type-Options", "nosniff");
      if (req.method === "HEAD") {
        res.end();
        return;
      }
      res.send(body);
    };

    const isValidSitemap = (body) =>
      typeof body === "string" &&
      (body.includes("<urlset") || body.includes("<sitemapindex"));

    try {
      let body = null;
      let fromLive = false;

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 25000);
        const upstream = await fetch(SITEMAP_API, {
          method: "GET",
          signal: controller.signal,
          headers: {
            Accept: "application/xml,text/xml,*/*",
            "User-Agent": "EnalahSitemapProxy/1.0 (+https://enalink.sa)",
          },
        });
        clearTimeout(timer);
        const text = await upstream.text();
        if (upstream.ok && isValidSitemap(text)) {
          body = text;
          fromLive = true;
        } else {
          logger.warn("sitemapLiveProxy upstream not usable", {
            status: upstream.status,
            preview: text.slice(0, 160),
          });
        }
      } catch (upstreamErr) {
        logger.warn("sitemapLiveProxy upstream failed, using static fallback", {
          message: String(upstreamErr?.message || upstreamErr),
        });
      }

      if (!body) {
        const fallback = await fetch(`${SITE_ORIGIN}/sitemap.xml`, {
          method: "GET",
          headers: {
            Accept: "application/xml,text/xml,*/*",
            "User-Agent": "EnalahSitemapProxy/1.0",
          },
        });
        const text = await fallback.text();
        if (!fallback.ok || !isValidSitemap(text)) {
          logger.error("sitemapLiveProxy static fallback failed", {
            status: fallback.status,
          });
          res
            .status(502)
            .type("text/plain")
            .send("Bad Gateway: sitemap unavailable");
          return;
        }
        body = text;
      }

      sendXml(
        body,
        fromLive
          ? "public, max-age=900, s-maxage=3600, stale-while-revalidate=86400"
          : "public, max-age=300, s-maxage=900, stale-while-revalidate=3600",
      );
    } catch (err) {
      logger.error("sitemapLiveProxy error", err);
      res.status(503).type("text/plain").send("Service Temporarily Unavailable");
    }
  },
);
