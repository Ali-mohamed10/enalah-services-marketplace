# Bot Prerender Wiring — Enala

**Date:** 2026-09-14  
**Goal:** Give search/social crawlers real HTML meta + JSON-LD for `/service/*`, `/user/*`, `/category/*` without migrating to Next.js.

---

## Architecture

```
Bot / social crawler
  → Firebase Hosting rewrite (/service|/user|/category)/**
  → Cloud Function seoBotGateway (User-Agent check)
  → Vercel /api/prerender?path=…
  → HTML snapshot (title, description, H1, JSON-LD)

Human browser
  → same Hosting rewrite
  → seoBotGateway
  → https://enalink.sa/index.html (SPA shell)
  → React hydrates as usual
```

Home `/` keeps strong static meta in `index.html` (no function hop).

---

## Code touched

| Piece | Path |
|-------|------|
| Prerender (fixed + aligned) | `marketplace-payment-gateway-main/api/prerender.js` |
| Bot gateway | `functions/index.js` (`seoBotGateway`) |
| Hosting rewrites | `firebase.json` |

### Prerender fixes (must deploy on Vercel)

- Service meta `description` always set (was `undefined`)
- `@type: Service` only (no Product)
- Offer only when price is a finite number (no fake `0`)
- AggregateRating only with real review counts
- 404 / unpublished / buyer profiles → `noindex` + HTTP 404
- Home/category titles aligned with React `pagesSeoConfig` / `categorySeoData`
- Breadcrumbs use real category URL when resolvable
- `og:type` for services = `website` (not `product`)

---

## Deploy status (2026-09-14)

| Layer | Status |
|-------|--------|
| Vercel `api/prerender.js` | Deployed to production (`backend-marketplaces`) |
| Firebase `seoBotGateway` | Created (`us-central1`) |
| Firebase Hosting rewrites + fresh `dist` | Released |

### Live checks (passed)

| Request | Result |
|---------|--------|
| Bot UA → `/category/hr-services` | Title/H1 match React SEO config + `CollectionPage` |
| Human UA → same URL | SPA `index.html` shell (larger HTML) |
| Prerender missing service | HTTP **404** + `noindex` |
| Prerender home | Current home title (no old “منصة العمل الحر الأولى…” copy) |

Optional cleanup (billing hygiene for Artifact Registry images):

```powershell
firebase functions:artifacts:setpolicy
```

Or redeploy functions once with `--force` if you want CLI to set the policy automatically.

---

## Validation checklist (manual — do not skip)

| Test | Expected |
|------|----------|
| Browser open `/service/{id}` | Normal SPA (React) |
| `curl -A "facebookexternalhit/1.1" https://enalink.sa/service/{id}` | HTML with **service title** + OG description (not home) |
| `curl -A "Googlebot" https://enalink.sa/category/hr-services` | Category title/H1 from SEO config |
| Missing service id as bot | HTTP **404** + `noindex` |
| [Rich Results Test](https://search.google.com/test/rich-results) on a live service | Service / Breadcrumb types as applicable |
| Facebook Sharing Debugger / WhatsApp preview | Refresh scrape shows listing OG |

Direct prerender (bypass Hosting):

```bash
curl "https://backend-marketplaces.vercel.app/api/prerender?path=/service/{id}"
```

---

## Performance notes

- Humans on service/user/category pay one Cloud Function hop (cold start possible). Acceptable trade-off for SEO; home and static assets unchanged.
- `Vary: User-Agent` set so CDN does not mix bot/human caches incorrectly.
- No new frontend npm SEO packages.

---

## Limitations

- Home bot traffic still uses static `index.html` (already correct for home).
- Community post URLs are not behind the gateway yet.
- Prerender category FAQ copy is a subset for some categories (P1 FAQs mirrored; others may be empty until synced).
- Cloaking risk is low only while prerender content mirrors the SPA (same titles/H1/facts). Keep React and prerender copy in sync when editing SEO strings.
