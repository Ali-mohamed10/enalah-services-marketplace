# Technical SEO Audit Checklist — Enalah (Oct 2026)

**Stack:** React + Vite SPA · Firebase Hosting (bot gateway) · Vercel sitemap/prerender · Supabase (migration in progress)  
**Production domain:** `https://enalink.sa`  
**Audit method:** Code inspection of real routes/components/APIs — not package presence alone.

| ID | Area | Finding | Impact | Recommended fix | Status |
|----|------|---------|--------|-----------------|--------|
| A1 | Sitemap API ↔ Supabase | `api/sitemap.js` mapped wrong columns (`category_id` / `gallery_images`) | Wrong/missing image + category signals | Remap + filter + paginate | **Fixed** |
| A2 | Prerender ↔ Supabase | Same wrong field names in service mapping | Bot HTML miss cover / breadcrumbs | Remap to `main_category`, `gallery_image_urls` | **Fixed** |
| A3 | Build sitemap | Firebase-only generator | Stale static sitemap after cutover | Prefer Supabase; Firebase fallback | **Fixed** |
| A4 | `index.html` hints | Firebase dns-prefetch/preconnect | Minor connection waste | Supabase project host | **Fixed** |
| A5 | Profile buyers | SPA indexed buyer profiles | Thin/private-ish URLs | `noIndex` when `userType === "buyer"` | **Fixed** |
| A6 | Seller sitemap quality | All non-buyer usernames | Thin profiles | Profiles with published services (Supabase path) | **Fixed** |
| A7 | Homepage / categories / blog / legal SEO | Unique titles via `seoConfig` + `<SEO>` | — | Keep; verified present | Verified OK |
| A8 | Service detail SEO | Dynamic title/desc/OG/schema from live service | — | Keep; depends on Supabase fetch | Verified OK |
| A9 | Canonicals | `normalizeCanonicalPath` + `buildAbsoluteUrl` → `enalink.sa` | — | Keep | Verified OK |
| A10 | robots.txt | Valid; private Disallow; sitemap refs | — | Keep; do not treat as ACL | Verified OK |
| A11 | Private routes | `PrivateRouteSEO` + page-level `noIndex` | — | Keep | Verified OK |
| A12 | Bot rendering | `seoBotGateway` → Vercel prerender for `/service|/user|/category` | CSR alone does **not** guarantee indexing | Keep architecture; fix Supabase mapping | Architecture OK |
| A13 | Home crawler HTML | Static meta + H1 in `index.html` | Good for `/` without function hop | Keep | Verified OK |
| A14 | JSON-LD | WebSite/Organization in HTML; Service/Breadcrumb via React; no fabricated ratings | — | Keep honesty rules | Verified OK |
| A15 | hreflang | ar / ar-SA / x-default same URL (Arabic-only site) | Acceptable for monolingual | Do not invent en pages | Verified OK |
| A16 | Community posts | Not in sitemap by design | Low editorial value | Keep excluded | Intentional |
| A17 | RLS | Anon can SELECT `published` services + public profiles | Correct for SEO | Do not weaken | Verified OK |
| A18 | CWV scores | No Lighthouse run in this session | Unknown | Measure in PageSpeed/GSC separately | **External** |
| A19 | GSC submit | Cannot verify submission from repo | — | Manual GSC steps in final report | **External** |
| A20 | Gateway deploy | Fixes need Vercel deploy of sitemap + prerender | Live SEO broken until deploy | Deploy after merge | **Ops** |

---

## Rendering reality (important)

| URL type | What crawlers get today |
|----------|-------------------------|
| `/` | Static `index.html` meta + placeholder H1 (good) |
| `/service/*`, `/user/*`, `/category/*` | Bots → prerender HTML; humans → SPA shell |
| Other public pages (blog, about, faqs…) | SPA shell only — meta via `react-helmet-async` after JS | Google generally executes JS, but social crawlers may not |

**Do not claim** client-side Helmet alone guarantees correct social/share previews for every route. Bot gateway covers the highest-value marketplace URLs.

---

## Implementation order

1. Fix `api/sitemap.js` + `api/prerender.js` Supabase mapping  
2. Upgrade `scripts/generate-sitemap.js` for Supabase  
3. `index.html` preconnect + Profile buyer `noIndex`  
4. Rebuild / validate XML locally where credentials allow  
5. Final report + GSC manual steps  
