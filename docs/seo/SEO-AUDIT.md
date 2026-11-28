# SEO Audit — Enalah (enalink.sa)

**Stack:** React + Vite SPA · Firebase Hosting · Firestore · Vercel API (sitemap + prerender)  
**Production domain:** `https://enalink.sa`  
**Last reviewed:** 2026-09-14

---

## Executive summary

The project already had a solid SEO foundation (`react-helmet-async`, `SEO.jsx`, `seoConfig.js`, build-time sitemap, dynamic sitemap API, and a prerender endpoint). This audit documents remaining gaps and what the foundation now covers.

> Meta tags alone do **not** fully solve SPA SEO. Google can render JS, but many social crawlers and some bots do not. See [SPA / prerender limitations](#spa--prerender-limitations).

---

## What is in place

| Area | Status | Location |
|------|--------|----------|
| Central SEO component | Done | `src/Components/SEO/SEO.jsx` |
| Page SEO config + JSON-LD helpers | Done | `src/data/seoConfig.js` |
| `react-helmet-async` provider | Done | `src/App.jsx` |
| Private-route noindex safety net | Done | `src/Components/SEO/PrivateRouteSEO.jsx` |
| Static sitemap (build) | Done | `scripts/generate-sitemap.js` → `public/sitemap.xml` |
| Dynamic sitemap (API) | Done | `marketplace-payment-gateway-main/api/sitemap.js` |
| Bot prerender HTML | Exists (not wired from Firebase Hosting) | `marketplace-payment-gateway-main/api/prerender.js` |
| `robots.txt` | Done | `public/robots.txt` |
| `index.html` fallback meta/OG | Done | `index.html` |
| Default OG image 1200×630 | Done | `public/og-image.jpg` (+ valid `og-image.png`) |

---

## Critical findings (historical → current)

### 1. OG image was invalid / too small — **fixed**

- Previously `og-image.png` was a tiny favicon or a JPEG mislabeled as PNG.
- Now: real **1200×630** assets; default social image is **`https://enalink.sa/og-image.jpg`** (~76 KB).

### 2. Missing description in shell HTML — **fixed**

- `index.html` includes `<meta name="description">`, OG/Twitter fallbacks, and home canonical.

### 3. Base64 used as `og:image` — **mitigated**

- `resolvePublicImageUrl()` rejects non-http(s) values (including `data:` URIs).
- Service / category / profile pages use this helper.

### 4. Private pages missing `noindex` — **mitigated**

- Many pages already set `noIndex`.
- `PrivateRouteSEO` covers admin, chat, wallet, orders, auth, payments, search, etc.

### 5. Firebase Hosting → prerender for bots — **implemented (deploy required)**

- Cloud Function `seoBotGateway` rewrites `/service/**`, `/user/**`, `/category/**`.
- Bots proxy to Vercel `api/prerender`; humans receive SPA `index.html`.
- See `docs/seo/PRERENDER-WIRING.md` for deploy order and curl checks.
- **Must deploy:** Vercel prerender first, then `firebase deploy --only functions:seoBotGateway,hosting`.

### Storage note (related to image SEO)

Marketplace media paths are now **public-read** in `storage.rules` (covers, gallery, avatars, community). Sensitive paths (chat, verification) stay private. Deploy storage rules to production before expecting crawlers to fetch images without download tokens.

---

## Sitemap strategy

### Build-time (static)

```bash
npm run generate:sitemap   # alone
npm run build              # runs generate-sitemap then vite build
```

Includes:

- Home, categories, category pages, community, contact, legal pages
- Published services from Firestore (when Admin credentials are available)
- Public seller / legacy profiles (excludes `userType === "buyer"`)

If Firebase Admin cannot authenticate at build time, the script still writes a **valid static sitemap** with public routes only (does not invent fake service URLs).

### Runtime (dynamic)

- `https://backend-marketplaces.vercel.app/api/sitemap.xml`
- Referenced from `robots.txt`
- Prefer submitting **both** sitemaps in Search Console, or use the dynamic one as primary for freshness

### Intentionally excluded from sitemaps

- `/admin/*`, `/chat/*`, `/messages`, `/wallet`, `/favorites`, `/orders`, `/notifications`
- `/auth/*`, `/verify-email`
- `/payment-success`, `/payment-failed`, `/deferred-payment/*`
- `/service/create`, `/service/edit/*`
- `/search` (thin / personalized result pages)

---

## Indexability by route type

| Route pattern | Index | Notes |
|---------------|-------|--------|
| `/` | Yes | Unique home metadata + FAQ schema |
| `/categories`, `/category/:id` | Yes | Category-specific titles/descriptions |
| `/service/:id` | Yes | From service data; error → noindex |
| `/user/:username` | Yes | Public profile; missing → noindex |
| `/community`, `/missing-services`, posts | Yes | Public community content |
| Legal / contact / complaints | Yes | Unique page configs |
| Auth, wallet, orders, chat, admin, payments | No | robots + meta noindex |
| `/search` | No | Avoid duplicate thin URLs |

---

## SPA / prerender limitations

1. **Client-rendered content:** Titles/descriptions for dynamic pages appear in the DOM after JS runs. Google generally renders; Bing/social may not without bot HTML.
2. **Bot gateway:** Firebase Hosting rewrites commercial paths to `seoBotGateway`, which proxies crawlers to `/api/prerender` on Vercel. See `PRERENDER-WIRING.md`.
3. **Do not claim** that Helmet alone equals SSR SEO parity with Next.js.
4. Keep React `seoConfig` and prerender copy aligned when editing titles/FAQs.

---

## Performance constraints (respected)

- No new heavy SEO libraries (kept existing `react-helmet-async`)
- No blocking network calls for metadata
- OG default uses compressed JPG
- Sitemap generation is build-time / serverless, not in the client bundle

---

## Manual follow-ups

1. Deploy Vercel prerender + Firebase `seoBotGateway`/hosting (see `PRERENDER-WIRING.md`) and run curl/Sharing Debugger checks.
2. Confirm live social profile URLs in Organization `sameAs`.
3. Submit sitemaps in Google Search Console + Bing Webmaster Tools (see `SEO-TOOLS-SETUP.md`).
4. Re-run Sharing Debugger after deploy for a sample `/service/:id` URL.
