# Technical SEO — Final Report (Enalah Marketplace)

**Date:** 2026-10-12  
**Scope:** Full-repo audit + fixes for React/Vite + Supabase migration SEO  
**Domain:** `https://enalink.sa`  
**Audit checklist:** `docs/seo/TECHNICAL-SEO-AUDIT-CHECKLIST-2026-10.md`

---

## 1. Issues discovered and fixed

| Issue | What was wrong | Fix |
|-------|----------------|-----|
| Live sitemap Supabase mapping | Used non-existent `category_id`, `gallery_images` | Mapped `main_category`, `category`, `gallery_image_urls`; filter `published`/`active`; paginate 1000-row pages |
| Live sitemap seller profiles | Listed every non-buyer profile | Supabase path: only usernames that appear on published services |
| Prerender Supabase mapping | Same wrong columns → weak OG images / category breadcrumbs | Correct camelCase mapping from Postgres rows |
| Build-time sitemap | Firebase Admin only | Prefer `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`; Firebase fallback; static+blog if neither |
| `index.html` resource hints | Still preconnected Firebase | dns-prefetch/preconnect → Supabase project host |
| Buyer profiles (SPA) | Indexable via Helmet | `noIndex` when `userType === "buyer"` (aligns with prerender) |
| Env docs | No note for sitemap service role | `.env.example` documents server-only keys for sitemap/prerender |

---

## 2. SEO features verified as working (code-level)

| Feature | Evidence |
|---------|----------|
| Unique titles/descriptions | `seoConfig.js` builders + page `<SEO>` on home, categories, services, profiles, blog, legal |
| Canonical absolute HTTPS | `normalizeCanonicalPath` + `buildAbsoluteUrl` → `https://enalink.sa` |
| Robots / noindex private | `PrivateRouteSEO` + page `noIndex` + `public/robots.txt` Disallow lists |
| Open Graph / Twitter | Helmet sets og:* / twitter:*; homepage fallbacks in `index.html` |
| JSON-LD honesty | WebSite + Organization in HTML; Service/Breadcrumb via React; no fabricated ratings |
| Arabic / RTL | `lang="ar"` `dir="rtl"`; hreflang ar / ar-SA / x-default (monolingual) |
| Bot prerender architecture | Firebase `seoBotGateway` → Vercel `/api/prerender` for `/service`, `/user`, `/category` |
| Live sitemap proxy | `/sitemap-live.xml` → `sitemapLiveProxy` → Vercel `/api/sitemap` |
| Hosting redirects | 301 legacy paths (`/all-services`, `/login`, …) in `firebase.json` |
| 404 / unpublished | SPA NotFound + ServiceDetails `noIndex`; prerender HTTP 404 + noindex |
| Automated SEO unit checks | `node scripts/test-seo.js` → **107 Passed / 0 Failed** |
| Static sitemap regen | `node scripts/generate-sitemap.js` → **245 URLs** written (Firebase fallback this session) |

---

## 3. Files changed

| File | Change |
|------|--------|
| `docs/seo/TECHNICAL-SEO-AUDIT-CHECKLIST-2026-10.md` | Audit table (issues → status) |
| `docs/seo/TECHNICAL-SEO-FINAL-REPORT-2026-10.md` | This report |
| `marketplace-payment-gateway-main/api/sitemap.js` | Correct Supabase schema + pagination + seller filter |
| `marketplace-payment-gateway-main/api/prerender.js` | Correct service field mapping |
| `scripts/generate-sitemap.js` | Supabase-first generator |
| `index.html` | Supabase preconnect; drop Firebase hints |
| `src/Pages/Profile/Profile.jsx` | Buyer `noIndex` |
| `.env.example` | Document `SUPABASE_*` for sitemap scripts |
| `public/sitemap.xml` | Regenerated (build artifact) |

---

## 4. Sitemap and robots.txt

### robots.txt (`public/robots.txt`)
- Accessible at site root after Hosting deploy.
- Allows public content; Disallows admin/auth/wallet/chat/orders/search/etc.
- Declares:
  - `https://enalink.sa/sitemap.xml` (static, from build)
  - `https://enalink.sa/sitemap-live.xml` (proxied dynamic)

### Static sitemap
- Generated at build: `npm run generate:sitemap` / `npm run build`.
- Includes: home, categories, blog articles, legal, published services, public seller profiles.
- Excludes: drafts, buyers, private utility routes, community post detail URLs (by design).

### Live sitemap
- Source: Vercel `api/sitemap.js` (must have `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` on Vercel after cutover).
- Same-domain URL for GSC: `https://enalink.sa/sitemap-live.xml`.

**This session:** build generator used **Firebase** fallback (no `SUPABASE_SERVICE_ROLE_KEY` in local `.env`). After cutover, set service role for CI/local to pull from Supabase.

---

## 5. Rendering / indexing limitations (verified, not assumed)

| Surface | Crawler reality |
|---------|-----------------|
| `/` | Strong static meta + H1 in `index.html` (no JS required) |
| `/service/*`, `/user/*`, `/category/*` | Bots get prerender HTML; humans get SPA |
| Blog, about, FAQs, community hubs | SPA + Helmet after JS — Google usually OK; many social bots may show generic/shell meta |
| Client Helmet alone | **Does not guarantee** correct social previews on non-prerendered routes |

No Next.js/SSR migration was introduced (per constraints). Existing bot gateway remains the justified approach.

---

## 6. Structured data

| Type | Where | Notes |
|------|-------|-------|
| `WebSite` | `index.html` | Sitewide |
| `Organization` | `index.html` | Contact + sameAs |
| `Service` + `BreadcrumbList` | Service pages (React + prerender) | Offer/rating only when real data exists |
| Category collection / FAQ | Category pages + prerender | Synced with `categorySeoData` |
| `Person` / profile schemas | Public seller profiles | Buyers noindex |
| Blog `Article` / `BlogPosting` | Blog article pages (existing) | Editorial content only |

No Product/fake AggregateRating added.

---

## 7. Performance / Core Web Vitals

| Item | Result |
|------|--------|
| Lighthouse / CrUX scores | **Not measured in this session** — do not invent numbers |
| Code change aiding CWV | Supabase preconnect instead of unused Firebase origins; existing logo preload retained |
| Recommendation | Run PageSpeed Insights + GSC Core Web Vitals on production after deploy |

---

## 8. Remaining issues and exact manual steps

### Must do (ops)

1. **Deploy Vercel gateway** with updated `api/sitemap.js` and `api/prerender.js`.  
2. **Set Vercel env:** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.  
3. **Redeploy Firebase Hosting** (`dist` + `robots.txt` + new `sitemap.xml`) so SPA + static sitemap ship.  
4. **Smoke-check:**
   ```bash
   curl -sI https://enalink.sa/robots.txt
   curl -s https://enalink.sa/sitemap.xml | head
   curl -s https://enalink.sa/sitemap-live.xml | head
   curl -sA "Googlebot" "https://enalink.sa/category/hr-services" | findstr /i title
   curl -s "https://backend-marketplaces.vercel.app/api/prerender?path=/service/{REAL_ID}" | findstr /i "<title>"
   ```
5. **Google Search Console** (if not already):
   - Verify domain property `enalink.sa` (DNS TXT preferred).
   - Submit `https://enalink.sa/sitemap.xml` and `https://enalink.sa/sitemap-live.xml`.
   - Use URL Inspection on 3 services + 1 seller + 1 category.
6. **Local/CI sitemap after cutover:** add `SUPABASE_SERVICE_ROLE_KEY` to secure env (never `VITE_*`).

### Optional / later

- Extend bot gateway to `/blog/*` if social sharing of articles is important.  
- Measure LCP/INP/CLS and fix image priorities on category grids if CrUX is poor.  
- After data migration, regenerate static sitemap from Supabase and confirm URL counts match live sitemap.

### Not claimed

- GSC verification or sitemap “Success” status (no GSC access from this session).  
- Production Live sitemap currently serving Supabase data (needs Vercel deploy + env).  
- Any specific Lighthouse score.

---

## 9. Quick verification log (this session)

| Check | Result |
|-------|--------|
| `node --check` sitemap.js / prerender.js | Pass |
| `node scripts/test-seo.js` | 107 Passed / 0 Failed |
| `node scripts/generate-sitemap.js` | 245 URLs; Firebase source (no local service role) |
| Sitemap XML structure | `urlset` + `<loc>` present |

---

*End of report.*
