# Technical SEO Changes — Enala

**Date:** 2026-09-14  
**Scope:** URL hygiene, duplicate handling, broken links, redirects, breadcrumbs, internal linking  
**Constraint:** React + Vite SPA on Firebase Hosting (no Next.js migration)

---

## Issues found

| Issue | Severity | Evidence |
|-------|----------|----------|
| Broken internal link `/all-services` | High | `FeaturedServicesSection.jsx` empty-state CTA (route does not exist) |
| Broken internal link `/signup?type=seller` | High | `VerifiedTrustSection.jsx` (auth lives under `/auth/signup`) |
| Weak category discoverability from footer | Medium | Footer “التصنيفات” pointed to `/#categories-section` only |
| Service pages used `history.back` instead of crawlable hierarchy links | Medium | `ServiceDetails.jsx` |
| BreadcrumbList JSON-LD without matching visible breadcrumbs | Medium | Category/Service/Profile |
| Service → category schema pointed at `/categories` instead of real category URL | Medium | `ServiceDetails` breadcrumb schema |
| No hosting-level 301s for legacy aliases | Medium | `firebase.json` had SPA rewrite only |
| Trailing-slash / legacy alias duplicates possible on SPA | Low–Med | Client could keep `/path/` and `/path` |

### Explicitly NOT treated as SEO bugs

| Pattern | Decision |
|---------|----------|
| `/search?q=` | Keep noindex; useful UX filters; not canonicalized away |
| Category `sortBy` client state | Not in URL today — no duplicate URL issue |
| Auth redirects to `/auth/signin` | App behavior — untouched |
| Payment gateway / PayTabs redirects | External + post-payment flows — untouched |
| `/user/:username?tab=services` | Soft UI state; canonical stays `/user/:username` via SEO component |
| Username case | Product rule `^[A-Za-z0-9_]+$` — **not** force-lowercased |

---

## Changes made

### 1. Broken links fixed

- `/all-services` → `/category/all-services`
- `/signup?type=seller` → `/auth/signup`
- Footer “التصنيفات” → `/categories`
- Footer adds “الخدمات غير الموجودة” → `/missing-services`

### 2. URL normalization (SPA)

New: `src/utils/routingSeo.js`, `src/Components/SEO/UrlNormalizer.jsx`

- Strip trailing slash (except `/`)
- Map legacy aliases: `/all-services`, `/signup`, `/signin`, `/login`, `/register`
- Lowercase safe static segments (`category`, `categories`, `service`, …)
- Lowercase category ids except legacy `Other`
- Preserve query/hash; use `history.replace`

### 3. Redirects

**Firebase Hosting 301** (`firebase.json`):

| Source | Destination | Type |
|--------|-------------|------|
| `/all-services` | `/category/all-services` | 301 |
| `/signup` | `/auth/signup` | 301 |
| `/signin` | `/auth/signin` | 301 |
| `/login` | `/auth/signin` | 301 |
| `/register` | `/auth/signup` | 301 |

**SPA `Navigate replace`** in `App.jsx` for the same aliases (covers client navigations).

Auth/payment temporary navigations were **not** converted to 301.

### 4. Breadcrumbs

New reusable `src/Components/SEO/Breadcrumbs.jsx` (`nav` + `ol`).

Visible + matching JSON-LD on:

- Category pages
- Service details
- Public profiles
- Categories hub

Service hierarchy now: Home → Categories → **Category** → Service (category URL resolved from `mainCategory` title).

### 5. Internal linking

| From | To | How |
|------|----|-----|
| Categories hub | P1 categories + missing-services | Quick links on `/categories` |
| Category | Related categories + missing-services | Existing related nav |
| Service | Category | Breadcrumb + category chip `Link` |
| Service | Related services (same category) | Lazy `RelatedServices` via `useServices` (cached, limited) |
| Service | Seller profile | Explicit text link under owner card |
| Footer | Categories / missing-services | Real routes |

Related services intentionally reuse `useServices` (page size 8, slice 4) — **no full collection scan**.

### 6. Performance notes

- No new heavy libraries
- Related services lazy-loaded
- Reuses existing services cache / hooks
- Breadcrumbs are static markup (no animation library)

---

## Routes affected

| Route | Change |
|-------|--------|
| `/category/:id` | Visible breadcrumbs |
| `/service/:id` | Breadcrumbs, category link, related services, seller link |
| `/user/:username` | Visible breadcrumbs |
| `/categories` | Intro + P1 quick links + breadcrumbs |
| Legacy aliases | 301 + SPA redirect |
| Home sections / footer | Link target fixes |

---

## Remaining manual checks

1. After deploy: hit `/all-services` and confirm **301** to `/category/all-services` (not only client replace).
2. GSC: monitor soft-404 for empty categories.
3. Confirm category title strings on services still match `serviceData.categories` titles (resolver depends on that).
4. Spot-check Related Services on a live service with inventory in its category.
5. Prerender/Firebase bot routing still open (see `SEO-AUDIT.md`) — separate infra task.

---

## Potential risks

| Risk | Mitigation |
|------|------------|
| Related services extra Firestore read | Limited query + shared cache; lazy mount |
| Category resolver miss if title mismatch | Falls back to `/categories` |
| Hosting redirect order | Listed before SPA rewrite in `firebase.json` |
| Over-normalization of usernames | Explicitly excluded |

---

## Files touched

- `src/utils/routingSeo.js` (new)
- `src/Components/SEO/UrlNormalizer.jsx` (new)
- `src/Components/SEO/Breadcrumbs.jsx` (new)
- `src/Components/ServiceDetails/RelatedServices.jsx` (new)
- `src/Components/ServiceDetails/ServiceHeader.jsx`
- `src/Pages/Service/ServiceDetails.jsx`
- `src/Pages/Category/CategoryPage.jsx`
- `src/Pages/Category/MainCategory.jsx`
- `src/Pages/Profile/Profile.jsx`
- `src/Components/home/FeaturedServicesSection.jsx`
- `src/Components/home/VerifiedTrustSection.jsx`
- `src/Components/Layouts/Footer.jsx`
- `src/App.jsx`
- `firebase.json`
- `docs/seo/TECHNICAL-SEO-CHANGES.md` (this file)
