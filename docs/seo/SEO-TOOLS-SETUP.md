# SEO Tools Setup Guide — Enalah

Manual configuration for Google Search Console, Bing Webmaster Tools, and Google Analytics 4.

**Do not commit secrets or fake measurement IDs.** Replace placeholders with your real values in the hosting / analytics console only.

---

## 1. Google Search Console (GSC)

### Create property

1. Open [Google Search Console](https://search.google.com/search-console).
2. Prefer a **Domain** property for `enalink.sa` (covers `www` and apex), **or** a URL-prefix property: `https://enalink.sa`.

### Domain verification (DNS)

1. GSC shows a TXT record (e.g. `google-site-verification=...`).
2. Add it at your DNS provider for `enalink.sa`.
3. Wait for DNS propagation, then click **Verify**.

### URL-prefix verification alternatives

- HTML file upload to Firebase Hosting `public/` / `dist/`
- HTML `<meta name="google-site-verification" content="YOUR_TOKEN" />` in `index.html` (only after you have a real token)
- Google Analytics / Tag Manager association (if already verified ownership)

### After verification

1. **Sitemaps → Add sitemap:**
   - `https://enalink.sa/sitemap.xml`
   - `https://backend-marketplaces.vercel.app/api/sitemap.xml` (optional second source for freshness)
2. Use **URL Inspection** on:
   - Home `/`
   - One category `/category/hr-services`
   - One live service `/service/{id}`
   - One public seller `/user/{username}`
3. Monitor **Coverage / Pages** and **Experience** reports weekly for the first month after launch.

### What you must configure manually

- DNS TXT or meta verification token
- Sitemap submission
- Optional: request indexing for priority URLs after major content launches

---

## 2. Bing Webmaster Tools

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters).
2. Add site `https://enalink.sa`.
3. Verify via:
   - **Import from Google Search Console** (fastest if GSC is already verified), or
   - Bing DNS / meta / XML file verification.
4. Submit sitemaps:
   - `https://enalink.sa/sitemap.xml`
   - Dynamic API sitemap (optional)
5. Review **Crawl Control** only if Bing is over-crawling (usually leave default).

---

## 3. Google Analytics 4 (GA4)

### Create property

1. [Google Analytics](https://analytics.google.com/) → Admin → Create GA4 property for Enalah.
2. Create a **Web** data stream with URL `https://enalink.sa`.
3. Copy the **Measurement ID** (`G-XXXXXXXXXX`).

### Environment variable (recommended)

Do **not** hardcode the ID in git if your process prefers env-based config. Example:

```bash
# .env.production (local / CI secret — never commit real secrets if policy forbids)
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

Wire the ID only through your existing analytics loader / Tag Manager. If GA is not yet installed in the React app, add a single lightweight gtag snippet gated on `import.meta.env.PROD` and a real measurement ID.

### Recommended events / conversions (marketplace)

| Event name | When to fire | Conversion? |
|------------|--------------|-------------|
| `sign_up` | Successful registration | Yes |
| `login` | Successful sign-in | Optional |
| `view_item` | Service details opened | No |
| `add_to_wishlist` | Favorite service | No |
| `begin_checkout` | Start purchase / wallet pay | Yes |
| `purchase` | Order paid successfully | Yes |
| `generate_lead` | Contact / complaint form submit | Yes |
| `search` | Site search performed | No |
| `share` | Service/profile share (if tracked) | No |

Map currency to `SAR` for purchase events.

### What must stay manual

- Creating the GA4 property and data stream
- Accepting Measurement Protocol / Ads linking if needed
- Consent mode / cookie banner compliance (legal decision)
- Linking GA4 ↔ Google Ads (if running ads)

---

## 4. IDs & env vars checklist

| Item | Where it lives | Commit to git? |
|------|----------------|----------------|
| GSC verification token | DNS or `index.html` meta | Token only after issued; prefer DNS |
| Bing verification | DNS / meta / file | Prefer DNS / GSC import |
| `VITE_GA_MEASUREMENT_ID` | `.env.production` / hosting env | Prefer env, not hardcoded |
| Firebase / Admin keys for sitemap | CI secret / local service account | **Never** commit |
| PayTabs / payout keys | Backend only | **Never** in React |

---

## 5. Post-deploy SEO checklist

- [ ] `https://enalink.sa/robots.txt` loads and lists both sitemaps
- [ ] `https://enalink.sa/sitemap.xml` returns valid XML
- [ ] Dynamic sitemap API returns 200
- [ ] View-source on home shows description + OG tags
- [ ] Client route to a service updates `<title>` in the document head (DevTools)
- [ ] Private URL (e.g. `/wallet`) has `noindex` after login redirect/render
- [ ] [Rich Results Test](https://search.google.com/test/rich-results) on home + one service
- [ ] [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) on home + one service
- [ ] GSC sitemap status = Success (may take hours)
- [ ] Bing sitemap submitted

---

## 6. Related docs

- Audit & limitations: [`SEO-AUDIT.md`](./SEO-AUDIT.md)
- In-app SEO: `src/Components/SEO/SEO.jsx`, `src/data/seoConfig.js`
- Sitemap generator: `scripts/generate-sitemap.js`
