# SEO Fixes Implementation — Enala

**Date:** 2026-09-14  
**Source of truth for issues:** `docs/seo/SEO-QA-REPORT.md` (verified against current code before changes)  
**Constraint:** React + Vite SPA — no Next.js migration

---

## 1. Issues verified before this pass

| QA ID | Issue | Status before this pass | Action |
|-------|--------|-------------------------|--------|
| I1 | Hosting not wiring bots to prerender | **Already fixed** (`seoBotGateway` + Firebase rewrites; live-tested) | Document only |
| O1 | Undefined service description in prerender | **Already fixed** | Document only |
| O2 | Prerender title/H1 drift | **Already fixed** | Document only |
| T1 | Product + fake price `0` in prerender | **Already fixed** | Document only |
| T2 | Prerender 404 still `index,follow` | **Already fixed** (`noIndex`) | Document only |
| O4 | React `ogType=product` | **Already fixed** (`website`) | Document only |
| O3 | PostDetails missing H1 | Still present | **Fixed** |
| I8 / T3 | SearchAction vs `/search` noindex | Still present | **Fixed** |
| I3 | Sitemap service eligibility loose | Partially true (legacy empty status) | **Hardened** |
| I5 | `/category/Other` always in sitemap | Still present | **Fixed** (dynamic include) |
| I7 | Loading SEO indexable | Still present | **Fixed** |
| I2 | Soft-404 HTTP 200 for humans | Architectural SPA limit | Documented; bots get real 404 via gateway |

---

## 2. Issues fixed in this pass

### Community Post H1 (O3)
- File: `src/Pages/Community/PostDetails.jsx`
- Added a visible `<h1>` from the first line of post content (fallback label by post type).

### SearchAction conflict (I8 / T3)
- Removed `SearchAction` / `potentialAction` from:
  - `index.html` WebSite JSON-LD
  - `generateWebSiteSchema()` in `src/data/seoConfig.js`
- Reason: `/search` is `Disallow` in robots + `noIndex` in app — must not advertise as an indexable search entry point.

### Loading states noindex (I7)
- `ServiceDetails`, `Profile`, `PostDetails` loading Helmet now sets `noIndex={true}` so temporary “جاري التحميل…” titles are not treated as indexable.

### Sitemap hardening (I3 / I5 / I4 mitigation)
- Files:
  - `scripts/generate-sitemap.js`
  - `marketplace-payment-gateway-main/api/sitemap.js`
- Added shared eligibility helpers (kept in sync in both files):
  - `isSitemapEligibleService` — requires non-empty title; allows missing/`published`/`active` status (matches app listing rules); excludes drafts/pending/rejected when `status` is set to those values.
  - `isOtherCategoryService` — detects Other inventory.
- `/category/Other` removed from static route lists; appended **only** when at least one eligible Other service exists.
- **Source of truth:** Dynamic Vercel sitemap (`/api/sitemap.xml`) for freshness; static Hosting `sitemap.xml` remains build-time snapshot (both generators share the same rules to limit silent drift).

---

## 3. Architecture decisions

### Prerender / bot gateway (already live)
```
Bot → Firebase Hosting (/service|/user|/category)/**
  → Cloud Function seoBotGateway
  → Vercel /api/prerender?path=…
Human → same rewrite → SPA index.html
```
Details: `docs/seo/PRERENDER-WIRING.md`

Prerender HTML must mirror public SPA facts (titles, H1, price when real, Service schema only). Not cloaking.

### Soft-404 (I2)
| Client | Missing service/user/category |
|--------|-------------------------------|
| Bot via gateway + prerender | HTTP **404** + `noindex` |
| Human SPA navigation | HTTP **200** shell + React `noindex` (Firebase Hosting SPA rewrite limitation) |

A true HTTP 404 for *all* unknown paths on Hosting would require routing every `**` through a function (higher latency/cost). Current compromise: commercial entity paths get real 404 for bots; humans keep SPA UX.

### Sitemap duality
Keep both URLs in `robots.txt` **on enalink.sa** (GSC rejects cross-domain vercel.app submissions):
1. `https://enalink.sa/sitemap.xml` — build artifact  
2. `https://enalink.sa/sitemap-live.xml` — Cloud Function proxy → Vercel live sitemap  

Prefer submitting **`sitemap-live.xml`** in GSC for freshness. Alias also available: `/api/sitemap.xml`.

---

## 4. Files changed (this pass)

| File | Change |
|------|--------|
| `src/Pages/Community/PostDetails.jsx` | H1 + loading noindex |
| `src/Pages/Service/ServiceDetails.jsx` | Loading noindex |
| `src/Pages/Profile/Profile.jsx` | Loading noindex |
| `src/data/seoConfig.js` | Remove SearchAction |
| `index.html` | Remove SearchAction |
| `scripts/generate-sitemap.js` | Eligibility + conditional Other |
| `marketplace-payment-gateway-main/api/sitemap.js` | Same |
| `scripts/test-seo.js` | Extra assertions |
| `docs/seo/SEO-FIXES-IMPLEMENTATION.md` | This doc |

---

## 5. Tests

```powershell
node scripts/test-seo.js
```

Added/extended checks for:
- No SearchAction in WebSite generator / `index.html`
- Prerender source has no Product dual-type / no `price \|\| "0"` / has `noIndex`
- Sitemap eligibility helpers present; Other not hardcoded
- Firebase bot rewrites + `functions/index.js` exist
- PostDetails includes `<h1>`
- Existing Service schema: no fake rating/price defaults

**Do not treat this as Rich Results / GSC validation.**

---

## 6. Manual deployment steps

1. Frontend Hosting (after build):
   ```powershell
   npm run build
   firebase deploy --only hosting
   ```
2. Vercel API (sitemap + already-deployed prerender):
   ```powershell
   cd marketplace-payment-gateway-main
   vercel --prod --yes
   ```
3. Functions only if `seoBotGateway` code changed (not required for this pass unless gateway edits).

---

## 7. Manual GSC validation (after deploy)

1. URL Inspection: home, one category, one published service, one profile, one missing service (bot path).  
2. Sitemaps: re-submit dynamic sitemap; confirm discovered URL trends.  
3. Coverage/Pages: watch soft-404 / excluded by noindex.  
4. Rich Results Test on a live service (Service / Breadcrumbs).  
5. Sharing Debugger on a service URL (social OG).

Do **not** claim indexing success from code alone.

---

## 8. Remaining limitations

| Item | Notes |
|------|--------|
| Human soft-404 still HTTP 200 | SPA Hosting rewrite |
| Community posts not in sitemap | Medium; intentional until UGC quality policy |
| Person `worksFor: Enalah` | Medium accuracy; not changed this pass |
| Footer complaints label → policy URL | Medium UX; not changed this pass |
| RelatedServices pageSize cache miss | Medium performance; separate |
| Dual sitemap still two URLs | Rules aligned; freshness still differs until next build |
| Prerender/React FAQ copy for some categories | Subset mirrored in prerender |

---

## 9. Intentionally not done

- Next.js migration  
- New SEO packages  
- Fake ratings/reviews/prices  
- Full catch-all Cloud Function for every path (cost/CWV risk)  
- Claiming Google ranking or Rich Result eligibility
