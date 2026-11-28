# Structured Data (JSON-LD) — Enalah

**Domain:** `https://enalink.sa`  
**Stack:** React + Vite SPA (`react-helmet-async`)  
**Date:** 2026-09-14  

> **Policy:** Only markup that accurately reflects visible page content and real business data.  
> No invented ratings, user counts, awards, fake reviews, or Product misuse.  
> **Validity is not claimed in this document** — run the validation checklist below after deploy.

---

## 1. Implementation architecture

| Piece | Path | Role |
|-------|------|------|
| Sanitizer / serializer | `src/utils/structuredData.js` | Strip empty values; safe `JSON.stringify`; no malformed scripts |
| Generators | `src/data/seoConfig.js` | Typed schema builders (Service, FAQ, Breadcrumbs, etc.) |
| Injection | `src/Components/SEO/SEO.jsx` | JSON-LD via Helmet; does not block render beyond normal meta |
| Sitewide static | `index.html` | `WebSite` + `Organization` for non-JS / early crawlers |
| FAQ source of truth | `src/data/faqsData.js` | Shared by Home FAQ UI + FAQPage schema |

Page-specific graphs are emitted only from the matching public page component.

---

## 2. Schema types implemented

| Type | Where used | Data sources | Notes |
|------|------------|--------------|-------|
| **Organization** | `index.html` (+ generator available) | Legal/contact facts: name, URL, logo, WhatsApp phone `+966563005123`, X `@Enalah_Com` | No aggregate rating / founder invents |
| **WebSite** | `index.html` (+ generator) | Site name, URL, description, `SearchAction` → `/search?q={search_term_string}` | Search route exists in `App.jsx` |
| **WebPage** | Home (`/`) | Title + description from `pagesSeoConfig.home` | Complements sitewide WebSite |
| **FAQPage** | Home; Category (when FAQs configured) | `HOME_FAQS_DATA`; `categorySeoData[id].faqs` | Only when same Q&A are rendered visibly |
| **CollectionPage** | Category | H1, meta description, path; nests **ItemList** as `mainEntity` when services loaded | Not Product |
| **ItemList** | Nested under CollectionPage (or standalone fallback) | Live services from `useServices` (max 20) | Reflects listed cards |
| **BreadcrumbList** | Category, Service, Profile | Same items as `Breadcrumbs` UI | Absolute URLs via `buildAbsoluteUrl` |
| **Service** | Service detail | Title, description, images (public http only), provider Person when known, category | **Not** Product |
| **Offer** | Service detail (conditional) | `price` + `SAR` only if `Number.isFinite(price)`; availability from publish status | No invented price `0` |
| **AggregateRating** | Service detail (conditional) | Service rating **or** `owner.sellerStats` only if `reviewCount > 0` and rating 1–5 | **Never** defaulted to 5/1 |
| **Review** | Service detail (conditional) | Only if `service.reviews[]` has real author name + rating | No placeholder author/date |
| **Person** | Public profile | Display name, username, optional jobTitle/about/image | No invented job title copy |

---

## 3. Types intentionally not used

| Type | Why not |
|------|---------|
| **Product** | Listings are professional services, not retail products under Google Product rich-result guidelines |
| **OfferCatalog** (homepage) | Prior static catalog invented generic Offers without real URLs/prices — removed |
| **LocalBusiness** / **Store** | Enalah is an online marketplace, not a single storefront location |
| **Fake AggregateRating / Review** | Violates Google spam policies; harms trust |
| **Article** / **BlogPosting** | No dedicated article CMS pages in current public IA |
| **HowTo** | No qualifying step-by-step HowTo UI |
| **VideoObject** | No primary video entities on public pages |
| **SoftwareApplication** | Not applicable |

---

## 4. Page map (quick reference)

### Home `/`
- Static: Organization, WebSite  
- React: WebPage, FAQPage (visible FAQs section)

### Category `/category/:categoryId`
- BreadcrumbList (matches UI)  
- CollectionPage + ItemList (when services exist)  
- FAQPage when `seoInfo.faqs` rendered via `CategoryFaqs`

### Service `/service/:id`
- Service (+ Offer / AggregateRating / Review only if data qualifies)  
- BreadcrumbList matching UI trail: Home → Categories → Category → Service

### Profile `/user/:username`
- Person  
- BreadcrumbList

### Private / auth / wallet / admin
- No commercial rich-result schema (noindex via existing SEO helpers)

---

## 5. Accuracy rules (enforced in code)

1. Strip `undefined` / empty strings / empty objects before serialization.  
2. Public images only (`http`/`https`); reject Base64 data URIs in schema/OG helpers.  
3. Do not expose private fields (chat, verification docs, emails, IBANs).  
4. FAQ schema text must match visible FAQ content (`faqsData` ↔ Home FAQs).  
5. Breadcrumb schema items must match the visible breadcrumb component props.  
6. Ratings require a positive review count — no silent defaults.

---

## 6. Validation checklist (required — do not skip)

After deploy (or against staging with public URLs), validate **manually**:

### A. Google Rich Results Test
1. Open [Rich Results Test](https://search.google.com/test/rich-results).  
2. Test:
   - `https://enalink.sa/`
   - One category URL (e.g. `/category/finance-accounting`)
   - One published service URL with a known price
   - One public profile URL  
3. Confirm expected types appear (FAQ, Breadcrumbs, etc.).  
4. Confirm **no** Product rich result unless you intentionally reintroduce Product with guideline-compliant content.  
5. Fix any “invalid” / “missing field” warnings that apply to types you intend to earn.

### B. Schema Markup Validator
1. Open [Schema Markup Validator](https://validator.schema.org/).  
2. Paste URL or extracted JSON-LD.  
3. Confirm graphs parse; investigate errors (not every warning blocks indexing).

### C. Google Search Console
1. After indexing, check **Enhancements** / rich result reports (FAQ, Breadcrumbs, etc. as available).  
2. Monitor for “Invalid object” / “Missing field” spikes after releases.  
3. Use URL Inspection on sample URLs to see Google’s rendered HTML + detected items.

### D. Smoke checks in-repo
```bash
node scripts/test-seo.js
```
Covers generator contracts (Service-only, no fake AggregateRating, sanitizer).  
**This does not replace Rich Results Test.**

---

## 7. Remaining limitations

| Limitation | Impact |
|------------|--------|
| SPA + prerender gap | Mitigated when `seoBotGateway` + Vercel prerender are **deployed** (see `PRERENDER-WIRING.md`). Until then, social/non-JS crawlers still see the SPA shell on deep links. |
| AggregateRating coverage | Many services lack review counts → no stars markup (intentional) |
| Review rich results | Service docs rarely embed `reviews[]`; seller reviews live elsewhere — Review nodes usually absent |
| Duplicate sitewide + React | Organization/WebSite in `index.html`; page graphs in React — avoid re-emitting identical Organization on Home |
| Currency / tax | Offer uses SAR listing price only; no tax/shipping nodes (N/A for digital/admin services) |
| Social `sameAs` | Only X profile confirmed in product UI; do not add LinkedIn/Instagram without real public profiles |

---

## 8. Change log (this implementation)

- Removed inaccurate homepage `Service` / `OfferCatalog` block from `index.html`.  
- Replaced `Service`+`Product` dual typing with **Service** only.  
- Removed invented AggregateRating defaults (`rating \|\| 5`, `count \|\| 1`).  
- Offer / AggregateRating / Review are conditional on real data.  
- Added `src/utils/structuredData.js` sanitizer used by `SEO.jsx`.  
- Added WebPage (home), CollectionPage (category), shared FAQ data wiring.  
- Documented validation steps without claiming pass/fail.
