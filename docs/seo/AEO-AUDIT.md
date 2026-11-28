# AEO Audit — Enalah (إنالة)

**Domain:** `https://enalink.sa`  
**Market:** Saudi Arabia (Arabic-first)  
**Stack:** React + Vite SPA · Firebase Hosting/Firestore · Vercel prerender/sitemap · `react-helmet-async`  
**Audit date:** 2026-09-22  
**Scope:** Answer Engine Optimization / generative-search readiness **without code changes**  
**Method:** Codebase + existing SEO docs inspection (not live ranking claims)

> **Claims policy:** This audit does **not** claim inclusion in Google AI Overviews, AI Mode, Gemini, ChatGPT, Perplexity, or any generative product. AEO here means clearer entities, extractable answers, accurate structure, and useful Arabic content for users and retrieval systems.  
> **Do not** treat AEO as markup tricks, fake FAQs, or mass near-duplicate pages.

---

## 1. Executive summary

Enalah already has a **strong traditional SEO base** for a React SPA marketplace:

- Central meta/JSON-LD (`SEO.jsx`, `seoConfig.js`, sanitizer)
- Honest schemas (Service-only, conditional Offer/AggregateRating, visible FAQ ↔ FAQPage)
- Category intros + FAQs on many commercial landings
- Home trust FAQs + 3-step “how it works”
- Breadcrumbs + Related services + legal/trust pages
- Bot prerender for `/service/*`, `/user/*`, `/category/*` via `seoBotGateway`

**AEO gap is primarily content & entity architecture**, not missing random schema types:

1. **Service pages are UGC-dependent** — description quality varies; few standardized answer blocks (what you get / buyer inputs / timeline / exclusions).
2. **No editorial content system** — no `/guides`, `/blog`, or problem-intent landings (قوى، زكاة، دراسة جدوى as pages).
3. **Entity “Enalah” is thin** — Organization exists, but no dedicated About / company entity page; legal pages are long and not answer-optimized.
4. **How-it-works is strong UX but weak as extractable structured Q&A** — visible 3 steps; no dedicated durable URL; HowTo schema intentionally unused (correct unless page is redesigned carefully).
5. **Profiles are Person-only** — marketplace sellers are freelancers; `worksFor: Enalah` is inaccurate for AEO entity graphs.
6. **Indexing reality (GSC context):** many `/service/*` URLs are *Discovered – not indexed* — AEO improvements help *after* crawl/index priority, they do not replace indexing wait or quality signals.

**Bottom line:** Continue honest markup; invest next in **answer-shaped Arabic content**, **seller listing quality**, **entity clarity**, and **internal links** — not schema spam.

---

## 2. Current AEO architecture

| Layer | What exists today | AEO role |
|-------|-------------------|----------|
| Shell meta | `index.html` title/description/OG + Organization/WebSite JSON-LD | Brand entity for non-JS / early crawl |
| Client SEO | `SEO.jsx` + `seoConfig.js` | Per-route titles, canonicals, JSON-LD |
| FAQ data | `faqsData.js` + `categorySeoData.*.faqs` | Visible Q&A + FAQPage where rendered |
| Commercial landings | `/category/:id` intros, H1, FAQs, ItemList | Best answer hubs for category intents |
| Transactional pages | `/service/:id` title/desc/Service schema | Entity: Service ↔ Person ↔ Category |
| Trust UX | Home `#how-it-works`, VerifiedTrust, legal pages | Explains escrow/payment/complaints |
| Discovery | Sitemap static + `sitemap-live.xml` proxy | URL inventory for crawlers |
| Bot HTML | Vercel prerender + Firebase `seoBotGateway` | Non-JS / social get real titles/H1/schema |
| Private surfaces | robots + `noIndex` | Correctly excluded (wallet/auth/search) |

**Not present (important for AEO expectations):**

- Blog / guides CMS routes
- Dedicated `/about` entity page
- Subcategory landing routes
- English locale site
- ProfilePage schema type
- Service-level FAQ blocks in UI
- HowTo JSON-LD (intentionally absent)

---

## 3. Critical issues

### C1 — Service answers are unstructured UGC

| Field | Detail |
|-------|--------|
| **Problem** | Service body is mostly free-text (`ServiceDescription` as `whitespace-pre-line`). No required sections for deliverables, buyer requirements, timeline, revisions, or exclusions. |
| **Why it matters** | Answer engines extract short, self-contained facts. Walls of text or slogan copy are hard to cite. |
| **Affected pages** | `/service/:id` |
| **Recommended solution** | Product + guidelines: structured listing fields (already partly guided in `SELLER-LISTING-GUIDELINES.md`) + UI sections (ماذا ستحصل / ما نحتاجه منك / المدة / غير مشمول). Enforce gently in create/edit forms. |
| **Expected benefit** | Higher extractability; better meta first sentences; clearer Service entity attributes. |
| **Complexity** | Medium–High (product + UI + seller education) |
| **Likely files** | `CreateService.jsx`, `ServiceForm`, `ServiceDescription.jsx`, `ServiceDetails.jsx`, seller guidelines |

### C2 — No durable educational / problem-intent content URLs

| Field | Detail |
|-------|--------|
| **Problem** | Saudi queries like “تحديث قوى”، “إقرار زكاة”، “كيف أشتري خدمة بضمان” have no dedicated public pages. Subcategory intents exist only as tags/options. |
| **Why it matters** | Generative search prefers citable pages that answer one question clearly. Category list pages help, but problem-intent pages convert discovery → understanding. |
| **Affected pages** | Sitewide IA; currently only `/`, `/category/*`, community UGC |
| **Recommended solution** | Small set of **editorial guides** (not hundreds of clones), linked to categories/services. Start with 5–10 high-intent Saudi admin topics with real inventory nearby. |
| **Expected benefit** | Answer coverage for non-brand queries; internal link fuel to commercial pages. |
| **Complexity** | High (content ops + optional new routes) |
| **Likely files** | New `pages/guides` (future), `App.jsx`, sitemap, footer/nav |

### C3 — Brand/entity story is fragmented

| Field | Detail |
|-------|--------|
| **Problem** | “What is Enalah?” is split across home hero, FAQs, legal walls, and footer. No concise About entity page. Organization schema is minimal (name, logo, phone, sameAs X). |
| **Why it matters** | Entity resolution (Organization ↔ marketplace ↔ Saudi services) needs a clear canonical fact page. |
| **Affected pages** | `/`, legal pages, Contact |
| **Recommended solution** | Add a short public **About / عن إنالة** page with verifiable facts only (what it is, who it serves, how money is held, contact). Link it from footer + Organization `url`/`sameAs` carefully. |
| **Expected benefit** | Stronger brand entity clarity for SEO/AEO. |
| **Complexity** | Low–Medium |
| **Likely files** | New About page, `App.jsx`, `Footer.jsx`, `seoConfig.js`, `index.html` Organization |

---

## 4. High-priority issues

### H1 — Category FAQ coverage is uneven

| Field | Detail |
|-------|--------|
| **Problem** | P1 categories often have good FAQs; several categories have `faqs: []` (`all-services`, logistics, Other, some thinner categories). |
| **Why it matters** | Category pages are the best scalable answer hubs already in the IA. Empty FAQ = missed Q&A surface. |
| **Affected pages** | `/category/*` with empty `faqs` |
| **Recommended solution** | Add 2–4 **genuine** buyer questions per category (no filler). Keep FAQPage only when UI renders them (already enforced). |
| **Expected benefit** | More extractable answers on commercial landings. |
| **Complexity** | Low–Medium (copy) |
| **Likely files** | `src/data/seoConfig.js` (`categorySeoData`), prerender `CATEGORY_SEO` sync |

### H2 — Home “how it works” is not a crawlable answer URL

| Field | Detail |
|-------|--------|
| **Problem** | Excellent 3-step escrow explanation lives at `/#how-it-works` (hash). Weak as a standalone citation target. |
| **Why it matters** | Hash fragments are poor durable answers for “كيف تعمل منصة إنالة؟”. |
| **Affected pages** | Home section; footer link `/#how-it-works` |
| **Recommended solution** | Either (a) promote a dedicated `/how-it-works` page reusing the same content, or (b) expand a visible FAQ/How section on `/` with clear H2 question phrasing (already close). Prefer one durable path over cloning. |
| **Expected benefit** | Better answer for process questions; optional future HowTo **only if** content remains visible and accurate. |
| **Complexity** | Medium |
| **Likely files** | `WhyChooseUsSection.jsx`, `App.jsx`, `Footer.jsx`, `seoConfig.js` |

### H3 — Person schema `worksFor: Enalah` misstates freelancers

| Field | Detail |
|-------|--------|
| **Problem** | `generatePersonSchema` sets `worksFor` Organization Enalah for public sellers. |
| **Why it matters** | Distorts entity graph (sellers are independent providers on a marketplace). |
| **Affected pages** | `/user/:username` |
| **Recommended solution** | Remove `worksFor` or replace with a weaker accurate relation if Schema.org supports marketplace affiliation without implying employment. Prefer omit. |
| **Expected benefit** | Cleaner Person ↔ Service relationships. |
| **Complexity** | Low |
| **Likely files** | `seoConfig.js`, prerender person block |

### H4 — Service pages lack on-page Q&A / definition blocks

| Field | Detail |
|-------|--------|
| **Problem** | Beyond description + buy box, little structured Q&A. Price/delivery exist in header but not as labeled fact rows consistently for extraction. |
| **Why it matters** | “كم سعر …؟” / “مدة التسليم؟” need clear labeled facts near H1. |
| **Affected pages** | `/service/:id` |
| **Recommended solution** | Fact strip: السعر، المدة، التصنيف، مقدم الخدمة (with links). Optional seller FAQ fields later. |
| **Expected benefit** | Easier snippet/answer extraction without inventing data. |
| **Complexity** | Low–Medium |
| **Likely files** | `ServiceHeader.jsx`, `ServiceDetails.jsx` |

### H5 — Community / missing-service posts are weak AEO assets

| Field | Detail |
|-------|--------|
| **Problem** | Post pages use truncated content as title/H1; no editorial framing; not in sitemap by design. |
| **Why it matters** | UGC can create noise or thin pages if indexed. |
| **Affected pages** | `/community/:postId`, `/missing-services/:postId` |
| **Recommended solution** | Keep selective indexing; strengthen hub pages; link posts to categories when topic is clear; avoid Article schema unless content quality bar exists. |
| **Expected benefit** | Prevent thin UGC from diluting entity clarity. |
| **Complexity** | Medium |
| **Likely files** | `PostDetails.jsx`, community hubs, sitemap policy |

### H6 — Prerender / React content parity remains an AEO ops risk

| Field | Detail |
|-------|--------|
| **Problem** | Category FAQs/titles duplicated in `prerender.js` vs `seoConfig.js`. Drift hurts bot answers. |
| **Why it matters** | Bots may see different answers than users (cloaking risk if material). |
| **Affected pages** | Bot HTML for home/category/service/profile |
| **Recommended solution** | Shared content source or automated parity tests after copy edits. |
| **Expected benefit** | Consistent answers across clients. |
| **Complexity** | Medium |
| **Likely files** | `api/prerender.js`, `seoConfig.js`, `scripts/test-seo.js` |

---

## 5. Medium-priority improvements

### M1 — Incomplete “definition first” on category pages
- **Problem:** Intros exist, but not always lead with a one-sentence definition (“خدمات الموارد البشرية على إنالة هي…”).
- **Why:** Definitions are highly extractable.
- **Solution:** Lead each category intro with 1 definition sentence + who it’s for.
- **Complexity:** Low · **Files:** `categorySeoData`

### M2 — Legal pages are trust-rich but not answer-shaped
- **Problem:** Long policy prose; poor for “كيف أسترجع مبلغاً؟” citation.
- **Why:** Trust Q&As should be short + link to policy detail.
- **Solution:** Add short FAQ blocks on Refund/Complaints/Shipping that mirror visible policy facts (no new legal claims).
- **Complexity:** Medium · **Files:** Legal pages, `seoConfig`

### M3 — Missing About / operator identity details
- **Problem:** Contact has WhatsApp/X/email form; no clear company narrative page.
- **Solution:** About page with only confirmable facts.
- **Complexity:** Low–Medium

### M4 — Related / contextual linking gaps
- **Problem:** Community → category/service links weak; blog nonexistent; guides nonexistent.
- **Solution:** When guides exist, mandatory related category/service modules; on community hubs, topic chips to categories.
- **Complexity:** Medium

### M5 — English secondary language is aspirational only
- **Problem:** `availableLanguage` includes `en` on ContactPoint; no EN public pages.
- **Solution:** Either remove EN claim from schema or add real EN summaries later — do not fake bilingual site.
- **Complexity:** Low (schema honesty) / High (real EN site)

### M6 — Footer complaints label mismatch (UX → trust signal)
- **Problem:** Label «الشكاوى والمقترحات» may point to policy not form (prior QA).
- **Solution:** Align label/target so users find the right trust path.
- **Complexity:** Low · **Files:** `Footer.jsx`

### M7 — Indexing queue vs AEO
- **Problem:** Many services Discovered-not-indexed in GSC.
- **Solution:** Quality + internal links + selective Request indexing; not more schema.
- **Complexity:** Process · ongoing

---

## 6. Low-priority improvements

| ID | Item | Notes |
|----|------|-------|
| L1 | Semantic `article` wrapping for service main body | Optional clarity; avoid large DOM churn |
| L2 | `time` elements for published/updated dates | If dates shown in UI |
| L3 | ProfilePage schema | Only if page clearly is a profile and Person remains accurate |
| L4 | Speakable / special AI meta | **Do not add** without clear product need |
| L5 | llms.txt / ai.txt hype files | **Not recommended** as AEO strategy here |
| L6 | Mass city landing pages | Explicitly avoid (KEYWORD-MAP) |

---

## 7. Page-type analysis

| Page type | AEO strengths | AEO weaknesses |
|-----------|---------------|----------------|
| **Home** | Clear H1, trust badges, FAQs, how-it-works steps, WebPage+FAQPage | Hash-only how-it-works; thin brand entity; trust H2s compete |
| **Categories hub** | Discovery + links | Limited answer depth |
| **Category** | Unique H1/intro/FAQ/schema CollectionPage | Uneven FAQs; list-heavy; options not landings |
| **Service** | H1=title, breadcrumbs, Service schema, seller link, related | UGC quality variance; weak fact labeling; no FAQ |
| **Seller profile** | Person schema, services list | `worksFor` inaccuracy; about may be empty |
| **Community** | Social proof / demand signals | Thin titles; weak entity links; not answer hubs |
| **Missing services** | Demand capture | Same thin-page risk |
| **Contact** | Phone/WhatsApp/X facts | Not an About entity page |
| **Legal** | Verifiable trust rules | Dense; not Q&A shaped |
| **Search** | Correctly noindex | N/A for AEO public answers |
| **Blog/Guides** | — | **Missing entirely** |

---

## 8. Content gaps (Saudi market)

High-value questions **not** well covered by durable public pages today:

| Theme | Example questions | Current coverage |
|-------|-------------------|------------------|
| Escrow / guarantee | كيف يضمن إنالة فلوس المشتري؟ | Home FAQ + how-it-works (good, but home-bound) |
| Tax invoices | هل تحصل على فاتورة ضريبية؟ | Home FAQ yes; little deep explanation |
| Deferred payment | متى يتاح الدفع الآجل للجمعيات؟ | Mentioned; eligibility details thin |
| Seller onboarding | كيف توثق حسابك كبائع؟ | Partial in FAQ |
| HR/Saudi platforms | قوى، أبشر أعمال، مدد | Tags/services only; no guide pages |
| Finance | زكاة، ضريبة قيمة مضافة، دراسة جدوى | Category FAQ partial; no guides |
| Legal | عقود عمل، لوائح | Category FAQ; disclaimers needed |
| NPO | تنمية موارد الجمعيات | Category content; deeper how-to missing |
| Disputes | كيف أفتح شكوى؟ | Policy page; not short answer + CTA clarity |
| Reviews | متى أقيّم البائع؟ | Product rules exist; public explainer thin |

---

## 9. Entity / knowledge-graph opportunities

| Entity | Current signal | Opportunity |
|--------|----------------|-------------|
| **Organization: Enalah** | JSON-LD + logo + phone + X | About page; consistent Arabic/English names; sameAs only real profiles |
| **WebSite** | Present; SearchAction removed (correct) | Keep |
| **Service** | Per listing | Link provider + category URLs consistently in UI+schema |
| **Person (seller)** | Profile | Drop inaccurate employment; emphasize jobTitle/about/services |
| **Category / Collection** | CollectionPage + ItemList | Treat categories as topical entities; stable H1 definitions |
| **Offer** | Conditional SAR price | Keep honest; never invent |
| **FAQ** | Home + some categories | Expand genuine Q&A |
| **HowTo** | Visible steps, no schema | Optional later on dedicated URL only |
| **Article** | None | Only if real editorial guides ship |

**Do not invent:** awards, user counts, ratings, certifications, fake press mentions.

---

## 10. Structured-data opportunities (honest only)

| Opportunity | Use? | Condition |
|-------------|------|-----------|
| Expand Organization on About | Yes | Facts visible on page |
| FAQPage on more categories | Yes | Visible FAQs only |
| FAQPage on Refund/Complaints short sections | Maybe | Visible matching Q&A |
| HowTo for 3-step purchase | Maybe | Dedicated page + exact steps; no marketing fluff as steps |
| ProfilePage | Maybe | If Google guidelines fit public seller profiles |
| Product | **No** | Services remain Service |
| Speakable / SpecialAnnouncement | **No** | Not justified |
| DiscussionForumPosting for community | Maybe later | Only if posts meet quality + labeling |

---

## 11. Internal-linking opportunities

| From → To | Status | Opportunity |
|-----------|--------|-------------|
| Category → Services | Strong (cards) | Keep |
| Service → Category | Strong (breadcrumb + chip) | Keep |
| Service → Seller | Present | Make more explicit text link (exists) |
| Seller → Services | Present | Keep |
| Service → Related services | Present (lazy) | Align cache/pageSize (perf) |
| Home → Categories/How/FAQ | Present | Add About |
| Community → Categories | Weak | Topic chips |
| Missing-services → Categories | Weak | Suggest matching categories |
| Legal FAQ → Contact/Complaints form | Partial | Clarify |
| Guides → Category/Service | N/A | When guides exist: mandatory related modules |
| Footer → Categories / Missing services | Present | Fix complaints target if still wrong |

---

## 12. Question-answer opportunities (priority list)

### Already partially answered (improve packaging)
1. كيف يضمن المشتري استلام الخدمة؟  
2. ما طرق الدفع وهل يوجد دفع آجل؟  
3. هل تصدر فواتير ضريبية؟  
4. كيف أنضم كبائع وما العمولة؟  
5. كيف أسحب أرباحي؟  

### Should become durable public answers next
6. ما هي منصة إنالة؟ (About)  
7. كيف أشتري خدمة خطوة بخطوة؟ (dedicated how-it-works)  
8. متى يتحول رصيد البائع من معلّق إلى متاح؟  
9. كيف أفتح نزاعاً / شكوى؟  
10. متى يمكنني تقييم البائع؟  
11. هل إنالة مناسبة للجمعيات؟ (deeper than one FAQ line)  
12. ما الفرق بين تصفح التصنيفات وطلب خدمة غير موجودة؟  

### Saudi problem intents (content, not clones)
13. مساعدة معاملات قوى / أبشر أعمال (guide → e-services)  
14. دراسة جدوى عبر مستقلين (guide → finance)  
15. صياغة عقد عمل (guide → legal, with disclaimer)  

---

## 13. Saudi-market content opportunities

| Opportunity | Format | Guardrails |
|-------------|--------|------------|
| Admin outsourcing for SMEs | Guide + category links | No fake “#1 platform” claims |
| Association fundraising / sustainability | Guide | Align with real inventory |
| E-gov transaction assistance | Guide | Don’t imply official government affiliation |
| Tax/Zakat support explainers | Guide | Disclaimer: not a substitute for licensed advisor when required |
| Escrow marketplace explainer | Evergreen page | Match actual wallet/pending rules |
| Seller verification explainer | Evergreen | Match real verification flow |

Avoid city-spam landings and competitor-brand keyword stuffing (per KEYWORD-MAP + seller guidelines).

---

## 14. Performance risks (AEO must not harm CWV)

| Risk | Why | Mitigation |
|------|-----|------------|
| Large editorial pages with heavy media | Hurts LCP/INP | Lightweight Arabic text-first guides; lazy images |
| Extra schema packages | Bundle bloat | Keep hand-rolled JSON-LD |
| Fetching Firestore for SEO on every view | Latency | Use existing data already on page |
| RelatedServices cold category scan | Known Medium issue | Align pageSize / reuse cache |
| Duplicating FAQ HTML + schema out of sync | Ops cost | Single source of truth |
| Mass new routes without inventory | Crawl budget waste | Only publish guides with internal links to live services |

---

## 15. Recommended implementation order

| Phase | Focus | Rationale |
|-------|--------|-----------|
| **0 — Hygiene (quick)** | Remove/fix `worksFor`; footer trust link clarity; schema language honesty (EN claim) | Low risk accuracy |
| **1 — Answer packaging on existing pages** | Category FAQ fill-in; service fact strip; stronger definition leads | Uses current IA |
| **2 — Entity page** | About إنالة + footer/Organization links | Brand entity for AEO |
| **3 — Durable process page** | `/how-it-works` from existing STEPS copy | Citable process answers |
| **4 — Seller structured listings** | Form sections + guidelines enforcement | Fixes service extractability at source |
| **5 — Editorial pilots** | 5–10 Saudi guides with related category/service modules | Real AEO content growth |
| **6 — Optional schema** | HowTo / ProfilePage / legal FAQs **only after** visible content | No schema-first |
| **7 — Ops** | Prerender↔React parity tests; GSC Request indexing for top services | Consistency + crawl |

### Explicitly do **not** do next
- Next.js migration for AEO  
- Fake FAQs / hidden FAQ HTML  
- Product schema for services  
- Fake reviews/stats/awards  
- Hundreds of near-duplicate AI pages  
- Claiming AI Overview placement  

---

## Appendix A — Evidence map (code)

| Area | Primary evidence |
|------|------------------|
| Routes | `src/App.jsx` |
| Meta/JSON-LD | `src/Components/SEO/SEO.jsx`, `src/data/seoConfig.js`, `src/utils/structuredData.js` |
| Home FAQs | `src/data/faqsData.js`, `src/Components/home/FAQs.jsx` |
| How it works | `src/Components/home/WhyChooseUsSection.jsx` |
| Category AEO | `CategoryPage.jsx`, `CategoryHeader.jsx`, `CategoryFaqs.jsx`, `categorySeoData` |
| Service AEO | `ServiceDetails.jsx`, `ServiceHeader.jsx`, `ServiceDescription.jsx`, RelatedServices |
| Profiles | `Profile.jsx`, `generatePersonSchema` |
| Bot HTML | `functions/index.js`, `api/prerender.js`, `docs/seo/PRERENDER-WIRING.md` |
| Seller quality | `docs/seo/SELLER-LISTING-GUIDELINES.md` |
| Keyword/Saudi intent | `docs/seo/KEYWORD-MAP.md` |

---

## Appendix B — Relationship to prior SEO work

This AEO audit **builds on** (does not replace):

- `SEO-AUDIT.md` / `SEO-QA-REPORT.md` / `SEO-FIXES-IMPLEMENTATION.md`
- `STRUCTURED-DATA.md`
- `ON-PAGE-SEO-CHANGES.md`
- `PRERENDER-WIRING.md`

Technical SEO foundations (canonicals, noindex private, honest Service schema, bot prerender) are **prerequisites**. AEO next steps are mostly **content structure + entity clarity + selective new pages**, not another schema rewrite.

---

**Status:** Audit complete. **No application code was modified** in this task. Implementation should wait for explicit go-ahead using the ordered phases above.
