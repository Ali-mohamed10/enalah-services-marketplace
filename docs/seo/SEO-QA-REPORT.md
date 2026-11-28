# SEO QA Report — Enala (إنالة)

**Auditor role:** Technical SEO + Web Performance  
**Domain:** `https://enalink.sa`  
**Stack:** React + Vite SPA · Firebase Hosting/Firestore · Vercel (sitemap + prerender APIs)  
**Review date:** 2026-09-14  
**Method:** Code inspection against live implementation (not docs-as-truth). Docs consulted: `SEO-AUDIT`, `KEYWORD-MAP`, `TECHNICAL-SEO-CHANGES`, `ON-PAGE-SEO-CHANGES`, `STRUCTURED-DATA`, `SEO-TOOLS-SETUP`.

> **Claims policy:** This report does **not** claim Google indexing success, ranking gains, or Rich Results eligibility. Lighthouse/PageSpeed alone are not used as SEO success proof. Metrics in Search Console / Bing / GA4 must be observed after property setup — none are invented here.

---

## Executive verdict

React-side public SEO (titles, descriptions, canonicals, private `noindex`, breadcrumbs, accurate JSON-LD generators, robots/sitemap wiring) is largely **production-ready for Googlebot with JS rendering**.

The main production gap remains **architecture**: Firebase Hosting still serves the SPA shell to non-JS / social crawlers, and the Vercel prerender API is **not wired** from Hosting. Separately, `api/prerender.js` is **out of sync** with the hardened React schema/meta rules and contains a real meta-description bug.

In-repo smoke tests: `node scripts/test-seo.js` → **53 passed** (generator contracts only — not a substitute for Rich Results Test).

---

## Severity legend

| Level | Meaning |
|-------|---------|
| **Critical** | Blocks intended discovery/indexing or misleads crawlers on primary commercial URLs |
| **High** | Significant quality or compliance risk; fix soon |
| **Medium** | Real SEO debt; prioritize after Critical/High |
| **Low** | Polish / edge cases |
| **Informational** | Context, intentional trade-offs, or monitoring notes |

---

## 1. Indexability QA

### Passed checks

| Check | Evidence |
|-------|----------|
| Public marketing routes exist and set Helmet SEO | `/`, `/categories`, `/category/:id`, `/service/:id`, `/user/:username`, community hubs, legal, contact |
| Private surfaces blocked in `robots.txt` | `/admin/`, `/auth/`, `/wallet`, `/orders`, `/messages`, `/search`, create/edit service, payments |
| `PrivateRouteSEO` safety net | `Layout.jsx` → prefixes match private areas; injects `noindex,nofollow` |
| Entity not-found → `noindex` | Service, profile, category invalid, post error, `NotFound` |
| Empty `Other` category → `noIndex` when `totalCount === 0` | `CategoryPage.jsx` |
| Canonical helpers force HTTPS + strip trailing slash | `normalizeCanonicalPath` / `buildAbsoluteUrl` |
| Firebase 301s for legacy aliases (no loops) | `/all-services`, `/signup`, `/signin`, `/login`, `/register` |
| Static sitemap URL shape | HTTPS, no trailing-slash drift on non-root URLs; matches App route patterns |
| Search intentionally non-indexable | `Disallow: /search` + page/`PrivateRouteSEO` noindex |

### Failed / risk findings

| ID | Issue | Severity | Status |
|----|-------|----------|--------|
| I1 | Firebase Hosting does **not** proxy bots to Vercel prerender; non-JS crawlers on deep links get **home** shell meta from `index.html` | **Critical** | Verified (`firebase.json` rewrite → `/index.html` only) |
| I2 | Soft-404: unknown URLs return **HTTP 200** + client `noindex` (SPA catch-all) | **High** | Verified |
| I3 | Sitemap includes services when `status` is missing/empty (only skips if status exists and is not published/active) | **Medium–High** | Verified (`generate-sitemap.js` / API sibling) |
| I4 | Dual sitemaps (Hosting static vs Vercel dynamic) can diverge | **Medium** | Verified in code; live sync needs manual check |
| I5 | `/category/Other` always listed in sitemap; page may `noindex` when empty | **Medium** | Verified |
| I6 | Community / missing-service **post URLs** can be indexable in Helmet but are **absent** from sitemaps | **Medium** | Verified |
| I7 | Service/profile **loading** SEO states omit `noIndex` (temporary “جاري التحميل…” titles) | **Medium** | Verified |
| I8 | `WebSite` `SearchAction` advertises `/search?q=` while `/search` is Disallow + noindex | **Medium** | Verified |
| I9 | Chat / payment / edit / admin pages often rely on `PrivateRouteSEO` only (no page-level SEO) | **Low** | Verified — still noindex via Layout |
| I10 | Auth is client-side (not React Router guard); SEO still noindexes private paths | **Informational** | Verified |

### Pages that may not be indexable as intended

| Intent | Reality |
|--------|---------|
| Index `/service/:id`, `/user/:username`, `/category/:id` | Strong for Google-with-JS; **weak for social / non-JS** until Hosting→prerender |
| Index community posts | Possible via crawl/links; **poor discovery** (not in sitemap) |
| Do not index empty `Other` | Meta noindex OK; **still in sitemap** → mixed signals |
| Do not index `/search` | Correct; SearchAction conflicts (I8) |

---

## 2. On-page QA

### Passed checks

| Check | Evidence |
|-------|----------|
| Home unique title/description | `pagesSeoConfig.home` + matching `index.html` primary meta |
| Single H1 on Home | `HeroSection` marketplace H1 |
| Category titles/H1s unique | `categorySeoData` covers all `serviceData` category ids |
| One H1 per category | `CategoryHeader` only; FAQs use H2 |
| Service titles/descriptions data-driven | `buildServicePageTitle` / `buildServiceMetaDescription` |
| Service H1 = listing title | `ServiceHeader` |
| Profile title/H1 from public fields | `buildProfilePageTitle`; sidebar H1 |
| Gallery alts + dimensions | Service gallery / cards |
| `lang="ar"`, `og:locale=ar_SA`, self-referencing hreflang | `index.html` + `SEO.jsx` |
| FAQ visible ↔ FAQPage (Home) | `HOME_FAQS_DATA` shared with `FAQs.jsx` |
| Footer internal links resolve to real routes | Verified against `App.jsx` |

### Failed / risk findings

| ID | Issue | Severity | Status |
|----|-------|----------|--------|
| O1 | Prerender service success path passes **undefined** `description` into `buildHtml` | **Critical** (when prerender used) | Verified (`prerender.js` ~L238–240: `description` never assigned) |
| O2 | Prerender home/category titles/H1 diverge from React `pagesSeoConfig` / `categorySeoData` | **High** | Verified |
| O3 | Community `PostDetails` success path has SEO title but **no `<h1>`** | **High** | Verified |
| O4 | Service page React `ogType="product"` while JSON-LD is `Service` only | **Medium** | Verified |
| O5 | Footer label «الشكاوى والمقترحات» links to `/complaints-policy` (legal), not `/complaints-suggestions` (form) | **Medium** | Verified |
| O6 | Person schema `worksFor: Enalah` for freelancers is inaccurate | **Medium** | Verified |
| O7 | `defaultDescription` wording ≠ `pagesSeoConfig.home.description` (fallback drift) | **Low** | Verified |
| O8 | Hero trust badges use multiple `<h2>` early in outline | **Low** | Verified |
| O9 | Duplicate titles across URLs | **Pass / Informational** | No conflicting static page-title map found; dynamic service titles depend on unique listing titles in Firestore |

### Duplicate title / meta notes

- Static page configs (`home`, categories, legal, community hubs) are **distinct** in code.
- Dynamic service/profile titles depend on Firestore content uniqueness — **manual sample checks** required in production.
- Do not claim “no duplicate titles sitewide” without a crawl of live URLs.

---

## 3. Technical QA

### Passed checks

| Check | Evidence |
|-------|----------|
| Legacy broken links (`/all-services`, `/signup?type=seller`) fixed in UI | Technical SEO changes reflected in components |
| Redirect loop risk among Firebase 301s | None among the five aliases |
| `UrlNormalizer` trailing-slash + legacy map | Client `replace`; Hosting 301 covers first hit for listed aliases |
| React JSON-LD: Service-only; no fake AggregateRating defaults | `generateServiceSchema` + sanitizer |
| `robots.txt` syntax | Valid Allow/Disallow; dual Sitemap lines |
| Breadcrumb UI ↔ BreadcrumbList on category/service/profile | Matched item builders |
| In-repo SEO script | 53 assertions passed |

### Failed / risk findings

| ID | Issue | Severity | Status |
|----|-------|----------|--------|
| T1 | Prerender JSON-LD still uses `@type: ["Service","Product"]`, `price \|\| "0"`, always InStock | **High** | Verified — contradicts React `STRUCTURED-DATA` rules |
| T2 | Prerender 404 HTML still emits `robots: index, follow` via shared `buildHtml` defaults | **High** (when prerender used) | Verified |
| T3 | SearchAction ↔ Disallow `/search` inconsistency | **Medium** | Same as I8 |
| T4 | Sitemap image URLs restricted to `http(s)` via `isValidImageUrl` (Base64 rejected) | **Pass** | Verified |
| T5 | RelatedServices / breadcrumbs use valid paths | **Pass** | Verified |
| T6 | Console errors from SEO stringify | **Pass (code)** | `serializeJsonLd` try/catch; live console still needs browser check |

### Redirect chains

- Documented aliases: **single-hop 301** Hosting → destination (no chain among those rules).
- Client `Navigate` + `UrlNormalizer` can duplicate Hosting behavior — redundant, not a loop (**Informational**).

---

## 4. Performance QA

### Passed checks

| Check | Evidence |
|-------|----------|
| No new heavy SEO packages | Runtime still uses existing `react-helmet-async` pattern; no schema-crawler libs added |
| Helmet JSON-LD is head-only | `SEO.jsx` + sanitizer; no blocking metadata fetches |
| Route-level code splitting | Lazy pages in `App.jsx`; Home below-fold lazy |
| RelatedServices lazy | `Suspense` on service page |
| Image dimensions / lazy thumbs | Gallery + cards reduce CLS risk |
| Default OG JPG | Compressed social default |
| `PrivateRouteSEO` no-op on public paths | Returns `null` unless private prefix |

### Performance concerns

| ID | Issue | Severity | CWV risk |
|----|-------|----------|----------|
| P1 | RelatedServices `useServices(..., pageSize: 8)` can miss category cache (`pageSize: 12`) and cold-fetch full category pool | **Medium** | Secondary network contention on cold service views — unlikely LCP killer |
| P2 | Unused large `public/og-image.png` (~MB class asset) still hosted; tags prefer `.jpg` | **Low** | Not on critical path unless linked |
| P3 | Base64 cover as `<img src>` when Storage URL missing | **Low** (pre-existing data model) | Can hurt LCP on some listings |
| P4 | Dual Helmet on some private pages | **Low** | Public CWV unaffected |
| P5 | `seoConfig.js` size pulled into chunks that import it | **Informational** | Parse cost only on those routes |

**Verdict:** SEO changes are **unlikely to materially damage Core Web Vitals**. Do not treat Lighthouse scores as proof of SEO health.

---

## 5. Structured data QA (cross-check)

| Surface | React (current) | Prerender API | Notes |
|---------|-----------------|---------------|-------|
| Home | WebPage + FAQPage; static WebSite/Organization in `index.html` | Older home copy + FAQ | Align when wiring bots |
| Category | BreadcrumbList + CollectionPage/ItemList + FAQPage | Generic titles; thinner markup | Align to `categorySeoData` |
| Service | Service + conditional Offer/Rating/Review + Breadcrumbs | Product+Service, fake price 0, undefined meta description | **Do not wire bots until fixed** |
| Profile | Person + Breadcrumbs | Present | Soften `worksFor` |

Rich Results / Schema.org Validator: **not run in this audit** → listed under manual verification.

---

## 6. Search engine tools — practical monitoring guide

Configure properties using `docs/seo/SEO-TOOLS-SETUP.md` (real verification tokens only — never invent IDs).

### 6.1 Google Search Console

| Monitor | Why | Cadence |
|---------|-----|---------|
| **Pages / indexing** — Indexed vs Not indexed | Confirms intended public URLs enter the index | Weekly (first 4–8 weeks), then biweekly |
| **Why pages aren’t indexed** (Excluded) | Catch `noindex`, soft-404, crawled-not-indexed, blocked by robots, duplicate without user-selected canonical | Weekly |
| **Sitemaps** | Submitted URL counts, discovered vs indexed, errors | After each deploy that regenerates sitemap; weekly |
| **URL Inspection** | Rendered HTML for `/`, one category, one service, one profile | After major SEO deploys |
| **Performance** — Queries, Impressions, Clicks, CTR, Average position | Organic demand & snippet quality (no fabricated baselines) | Weekly |
| **Core Web Vitals / Experience** | Field CWV (CrUX) — separate from lab Lighthouse | Monthly |
| **Manual actions** | Spam / hacking penalties | After alerts; monthly glance |
| **Security issues** | Compromised site warnings | After alerts |
| **Enhancements** (FAQ, Breadcrumbs, etc. as available) | Structured-data validity in Google’s view | Weekly after schema changes |

**Priority URL Inspection set (examples):**

1. `https://enalink.sa/`  
2. `https://enalink.sa/category/hr-services` (or another live category)  
3. One published `https://enalink.sa/service/{id}`  
4. One public `https://enalink.sa/user/{username}`  
5. One known soft-404 / deleted service (expect exclusion, not ranking)

Submit both sitemaps if both stay live; prefer the **dynamic** sitemap for freshness once parity is confirmed.

### 6.2 Bing Webmaster Tools

| Monitor | Why |
|---------|-----|
| Index / crawl stats | Bing rendering differs from Google; SPA risk higher |
| Sitemap status | Same URLs as GSC |
| SEO reports / blocked URLs | Catch robots or soft-404 patterns |
| Import from GSC | Fastest verification path |

Cadence: biweekly for the first month, then monthly if stable.

### 6.3 Google Analytics 4

Do **not** invent Measurement IDs or current conversion rates.

| Monitor | SEO relevance |
|---------|----------------|
| Organic Sessions / Users | Correlate with GSC clicks (expect lag / attribution differences) |
| Landing pages (organic) | Which SEO surfaces convert |
| Engagement rate / engaged sessions | Quality of SEO traffic |
| **Important conversion events** (configure if not already): `sign_up`, `login`, `purchase` / order complete, wallet top-up success, `generate_lead` (contact / missing-service request), service create publish | Business outcomes of SEO — not rankings alone |
| Core Web Vitals via GA4 / CrUX linkage if enabled | Complements GSC Experience |

---

## 7. Issues requiring manual verification

| Item | How |
|------|-----|
| Google rendered HTML for a live service URL | GSC URL Inspection → View crawled page |
| Social crawler OG on deep links | `curl`/Sharing Debugger with Facebook/WhatsApp UA against `/service/{id}` on `enalink.sa` |
| Live Hosting sitemap vs Vercel API sitemap parity | Diff URL counts and sample IDs |
| Empty `Other` in production | Compare inventory vs sitemap entry |
| Rich Results Test + Schema Markup Validator | Home, category, service, profile after deploy |
| Duplicate dynamic titles | Sample 20 services / sellers in GSC or crawl |
| Storage public-read deployed | Confirm cover images load without tokens for bots |
| GSC/Bing/GA4 property setup complete | Per `SEO-TOOLS-SETUP.md` |
| Browser console on public pages | Confirm no Helmet/JSON-LD runtime errors |

---

## 8. Critical fixes (ordered)

1. **Decide bot delivery path** — Wire Firebase Hosting (or edge proxy) to prerender for `/service/*`, `/user/*`, `/category/*`, `/` **or** accept Google-JS-only SEO and document social OG limitations.  
2. **Before any Hosting→prerender wiring:** fix `prerender.js`:
   - Assign real service `description` (reuse React truncate helpers)
   - Align titles with `pagesSeoConfig` / `categorySeoData` / service builders
   - Service schema: Service-only; Offer only with finite price; no Product; 404 → `noindex`
3. Soft-404 strategy (product/infra): true 404 status for missing entities where feasible (Cloud Function / prerender status codes already partially exist on API).  
4. Add `<h1>` on community post detail pages.  
5. Resolve SearchAction vs `/search` noindex (remove SearchAction **or** allow a public search landing intentionally).

---

## 9. Recommended next steps

| Priority | Action |
|----------|--------|
| P0 | Fix prerender meta/schema drift (O1, T1, T2, O2) |
| P0 | Product decision: wire Hosting → prerender (I1) |
| P1 | Sitemap: require `status === "published"` (or equivalent) only; revisit always-including empty `Other` |
| P1 | Add community post URLs to dynamic sitemap **or** set deliberate `noindex` if UGC should not rank |
| P1 | Footer link: `/complaints-suggestions` vs policy label fix (O5) |
| P2 | Soften Person `worksFor`; change service `ogType` away from `product` |
| P2 | Align RelatedServices cache `pageSize` with category (P1 performance) |
| P2 | Loading-state SEO → `noIndex` until content resolves |
| P3 | Complete GSC + Bing + GA4 setup; begin weekly monitoring checklist (§6) |
| P3 | Run Rich Results Test; record results in this doc’s change log after validation |

**Out of scope (per constraints):** Next.js migration; new SEO npm packages; unsupported indexing claims.

---

## 10. SPA architecture limitations (persistent)

1. **Client-rendered metadata** for Firestore-backed pages appears after JS — Google often renders; Bing/social often do not.  
2. **Helmet ≠ SSR.** Parity with server-rendered HTML requires prerender/SSR/edge HTML for bots.  
3. **Soft-404s** are inherent to SPA Hosting rewrites unless edge logic returns non-200.  
4. **Dual content systems** (React vs prerender) will diverge unless generators are shared or tests enforce parity.  
5. **Do not claim** “fully SEO-complete” while I1 remains open.

---

## 11. Summary scorecard

| Area | Code (React) | Production crawl reality |
|------|--------------|---------------------------|
| Indexability controls | Strong | Soft-404 + prerender unwired weaken outcomes |
| On-page public pages | Strong | Deep-link non-JS / prerender drift weak |
| Structured data | Strong (React) | Prerender outdated / unsafe |
| Technical hygiene | Strong | SearchAction conflict; dual sitemaps |
| Performance impact of SEO work | Acceptable | RelatedServices cold path watch |
| Tooling / measurement | Docs ready | Manual setup + ongoing monitoring required |

---

## 12. Change log

| Date | Note |
|------|------|
| 2026-09-14 | Initial post-implementation QA report from code audit. Rich Results / GSC live metrics **not** claimed. |
| 2026-09-14 | Follow-up: prerender API hardened; Firebase `seoBotGateway` + hosting rewrites added. **Deploy + curl validation still required** (`docs/seo/PRERENDER-WIRING.md`). |
| 2026-09-14 | Follow-up fixes: PostDetails H1, SearchAction removed, loading noindex, sitemap eligibility + conditional Other. See `docs/seo/SEO-FIXES-IMPLEMENTATION.md`. |
