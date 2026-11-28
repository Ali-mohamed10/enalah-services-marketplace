# On-Page SEO Changes — Enala

**Date:** 2026-09-14  
**Sources:** `docs/seo/KEYWORD-MAP.md`, `docs/seo/SEO-AUDIT.md`  
**Constraint:** Reused `SEO.jsx` / `seoConfig.js` — no redesign, no Next.js

---

## Pages updated

| Page / surface | Changes |
|----------------|---------|
| `/` (Home) | H1 aligned to marketplace identity + benefit line; existing unique title/description retained |
| `/categories` | Explicit H1 «تصفح تصنيفات الخدمات»; unique intro; P1 quick links |
| `/category/:id` | Unique title/description/H1 from map; short hero subtitle (not meta text); intro + options; FAQ; related links; services H2 (sr-only); `Other` noindex when empty |
| `/service/:id` | Data-driven title + meta via helpers; cleaner keywords; gallery width/height + alts |
| `/user/:username` | Data-driven title/description; safer alts; H1 name + job title as support text |
| Community / missing-services / contact / legal | Already unique via `pagesSeoConfig` — kept; H1s already present |

---

## Titles added / refined

Central helpers in `seoConfig.js`:

- `buildServicePageTitle(service, owner)` → `{title} | {seller} | إنالة`
- `buildProfilePageTitle(user)` → `{name} | {jobTitle} على إنالة`
- Category titles remain per `categorySeoData.*.title` (KEYWORD-MAP)
- Home: `إنالة | خدمات إدارية ومهنية بضمان في السعودية`

---

## Descriptions added / refined

- `buildServiceMetaDescription` — from real description (stripped/truncated) or natural fallback (no fake stats)
- `buildProfileMetaDescription` — from public `about` or role-based fallback (no email/phone)
- Category descriptions: unique Arabic commercial copy per category in `categorySeoData`
- Category hero uses **subtitle** (short UX line), separate from meta description

---

## H1 changes

| Page | H1 |
|------|-----|
| Home | «منصة الخدمات الإدارية والمهنية» + benefit line |
| Categories hub | «تصفح تصنيفات الخدمات» |
| Category | `categorySeoData.h1` (one H1 in header) |
| Service | Service title (unchanged, already H1 in `ServiceHeader`) |
| Profile | Seller `fullName` / username |

Heading hierarchy: category intro → services list (H2 sr-only) → FAQ H2 → related H2.

---

## Content changes

- Category intros + FAQs (P1 heavy) already from keyword map; hero no longer dumps meta description into the UI
- Short subtitles for P1 categories
- Empty `Other` category gets `noindex` when zero services
- Profile: job title shown once under H1 (no private SEO leakage)

---

## Image SEO changes

| Location | Change |
|----------|--------|
| Service gallery main | `width`/`height`, meaningful alt from title |
| Gallery thumbs | numbered alts + dimensions + lazy |
| Service cards | alt from title; fallback OG jpg; owner alt |
| Profile avatar | alt with name + job title; dimensions |
| Admin badge | empty alt (decorative) |

Base64 architecture untouched.

---

## Pages intentionally excluded

- Auth, wallet, orders, chat, admin, payments, search (`noindex`)
- Thin educational `/guides` (not in product yet)
- City landing pages (policy: none by default)

**Public profiles:** remain **indexable** when the username route is public and has a real profile — valuable for seller discovery. Private fields (email) stay UI-gated to owner/admin and out of meta.

---

## Remaining recommendations

1. Seller listing quality (see `SELLER-LISTING-GUIDELINES.md`) — biggest lever for service SERP snippets  
2. Validate titles/CTR in GSC after deploy  
3. Bot prerender still needed for social OG on `/service/*` (infra)  
4. Deploy updated `storage.rules` for public media reads  
5. Optional: visible (non-sr-only) H2 above category grids if UX wants it  

---

## QA checklist (production)

- [ ] View-source / DevTools on `/` → unique title + description + one H1  
- [ ] `/categories` → H1 + title from hub config  
- [ ] Open 2 different categories → different titles, descriptions, H1s  
- [ ] Open a service → title includes service name; description matches body start  
- [ ] Open a seller profile → title includes name/job; no email in meta  
- [ ] Images: cover has alt; CLS not worsened (width/height present)  
- [ ] `/category/Other` with zero services → `noindex`  
- [ ] Private routes still `noindex`  
- [ ] Facebook/WhatsApp share debugger on home (static OG)  

---

## Files touched

- `src/data/seoConfig.js`
- `src/Pages/Category/CategoryHeader.jsx`
- `src/Pages/Category/CategoryPage.jsx`
- `src/Pages/Category/MainCategory.jsx`
- `src/Pages/Category/ServiceCard.jsx`
- `src/Pages/Service/ServiceDetails.jsx`
- `src/Pages/Profile/Profile.jsx`
- `src/Components/Profile/ProfileSidebar.jsx`
- `src/Components/home/HeroSection.jsx`
- `src/Components/ServiceDetails/ServiceGallery.jsx`
- `docs/seo/ON-PAGE-SEO-CHANGES.md`
