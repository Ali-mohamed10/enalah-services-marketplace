# Keyword Research — Saudi Arabia | Enala (إنالة)

**Market:** Saudi Arabia (Arabic-first)  
**Domain:** `https://enalink.sa`  
**Product:** Service marketplace — administrative & professional B2B services  
**Date:** 2026-09-26  
**Researcher:** Senior SEO Strategist (Saudi/Arabic specialization)  
**Prerequisites read:** `SEO-AUDIT.md`, `KEYWORD-MAP.md` (v1), `AEO-TOPICAL-MAP.md`, `seoConfig.js`, `serviceData.js`, `sitemap.xml`

> **Data integrity policy:**  
> Search volume, KD, CPC, competition scores, and competitor traffic/authority are **NOT fabricated** in this document.  
> All quantitative metrics are marked: **"Requires validation — [Tool Name]"**.  
> Only SERP observations directly witnessed during research are stated as fact.

---

## Table of Contents

1. [Codebase & SEO Infrastructure Baseline](#1-codebase--seo-infrastructure-baseline)
2. [Saudi SERP Research — Observations](#2-saudi-serp-research--observations)
3. [Keyword Discovery & Clusters](#3-keyword-discovery--clusters)
4. [Arabic Search Behavior Analysis](#4-arabic-search-behavior-analysis)
5. [Competitor Landscape — SERP Evidence](#5-competitor-landscape--serp-evidence)
6. [Saudi Local SEO Assessment](#6-saudi-local-seo-assessment)
7. [Content Gaps](#7-content-gaps)
8. [Data Requiring External Validation](#8-data-requiring-external-validation)

---

## 1. Codebase & SEO Infrastructure Baseline

### 1.1 Existing Route Map (from `App.jsx` + `sitemap.xml`)

| Route | Type | Indexed | Current Title Source |
|-------|------|---------|---------------------|
| `/` | Home | Yes | `pagesSeoConfig.home` |
| `/categories` | Hub | Yes | `pagesSeoConfig.categories` |
| `/category/:categoryId` | Category (×12) | Yes | `categorySeoData[categoryId]` |
| `/service/:id` | Service | Yes | `buildServicePageTitle()` |
| `/user/:username` | Profile | Yes | `buildProfilePageTitle()` |
| `/community` | Community | Yes | `pagesSeoConfig.community` |
| `/community/:postId` | Post | Yes | Dynamic |
| `/missing-services` | Demand | Yes | `pagesSeoConfig.missingServices` |
| `/blog` | Blog hub | Yes | `pagesSeoConfig.blog` |
| `/blog/:slug` | Article | Yes | Per-article data |
| `/about` | About | Yes | `pagesSeoConfig.about` |
| `/contact` | Contact | Yes | `pagesSeoConfig.contact` |
| `/faqs` | FAQs | Yes | Static |
| `/complaints-suggestions` | Feedback | Yes | `pagesSeoConfig.complaintsSuggestions` |
| Legal pages (×6) | Legal | Yes | `pagesSeoConfig.legal.*` |
| Auth/admin/wallet/chat/orders | Private | **No** | `noindex` via `PrivateRouteSEO` |

### 1.2 Existing Category Slugs & Arabic Names

| Slug | Arabic Title | Options (subcategories) |
|------|-------------|-------------------------|
| `all-services` | جميع الخدمات | — |
| `admin-services` | الخدمات الإدارية والتنظيمية | إدخال بيانات، إدارة حسابات، تنظيم ملفات |
| `hr-services` | الموارد البشرية / شؤون الموظفين | كتابة سيرة ذاتية، استشارات HR، توظيف |
| `finance-accounting` | المالية والمحاسبة | محاسبة، دراسة جدوى، تحليل مالي |
| `legal-governance` | الحوكمة والخدمات القانونية | صياغة عقود، استشارات قانونية، حوكمة شركات |
| `marketing-media` | التسويق والإعلام | إدارة سوشيال ميديا، كتابة محتوى، تصميم إعلانات |
| `tech-info` | التكنولوجيا والمعلومات | برمجة مواقع، تطبيقات موبايل، دعم فني |
| `training-capacity` | التدريب وبناء القدرات | دورات تدريبية، حقائب تدريبية، توجيه مهني |
| `logistics-support` | خدمات الدعم اللوجستي | شحن، تخزين، توصيل |
| `financial-sustainability` | تنمية الموارد المالية والاستدامة | جمع تبرعات، خطط استدامة، كتابة مقترحات |
| `e-services` | الخدمات الإلكترونية | تحويل رقمي، أتمتة، خدمات سحابية |
| `project-management` | إدارة المشاريع والإسناد الحكومي | إدارة مشاريع، مناقصات، تقارير إنجاز |
| `Other` | خدمات أخرى | خدمات متنوعة، أخرى |

### 1.3 Existing Blog Content (from `sitemap.xml`)

10 published articles covering:
- Buyer guide (purchasing with guarantee)
- Seller guide (publishing a service)
- Administrative outsourcing vs hiring
- Feasibility studies for Saudi startups
- Government e-services guide
- Organizational structure for startups
- Commercial contracts for Saudi companies
- Qiwa platform guide
- Tender specifications / RFP preparation
- Writing service titles & descriptions

### 1.4 Live Service Inventory (from `sitemap.xml`)

The sitemap contains 90+ individual service URLs. Representative service types observed:

- تأسيس جمعية أهلية
- تفعيل ناجز أعمال
- خدمات ضريبة القيمة المضافة
- محاسب عن بعد
- تقييم الحوكمة والامتثال
- صياغة عقود
- إعداد العرض الفني والمالي
- تحسين محركات البحث (SEO)
- إدارة حسابات التواصل الاجتماعي
- حقائب تدريبية
- مشاريع منصة إحسان
- هندسة مشاريع القطاع غير الربحي
- كتابة سياسات ولوائح للجمعيات
- تصميم الهيكل التنظيمي

### 1.5 Current SEO Metadata Quality Assessment

| Element | Status | Notes |
|---------|--------|-------|
| Home `<title>` | ✅ Optimized | إنالة \| خدمات إدارية ومهنية بضمان في السعودية |
| Home `<meta description>` | ✅ Good | Includes trust signals (ضمان مالي، فواتير ضريبية، دفع آجل) |
| Category titles | ✅ Applied | All 12 categories have unique titles via `categorySeoData` |
| Category H1s | ✅ Applied | Distinct from page titles |
| Category FAQs | ✅ Applied | 3-5 FAQs per category with JSON-LD schema |
| Service titles | ✅ Dynamic | `{title} | {seller} | إنالة` pattern |
| Profile titles | ✅ Dynamic | `{name} | {jobTitle} على إنالة` |
| JSON-LD schemas | ✅ Multiple | Organization, WebSite, FAQ, BreadcrumbList, ItemList, CollectionPage |
| Sitemap | ✅ Comprehensive | Static + dynamic; includes image extensions |
| robots.txt | ✅ Configured | Private routes excluded |
| Canonical URLs | ✅ `UrlNormalizer` | Handles trailing slashes, query params |
| Bot prerender | ⚠️ Built, not deployed | `seoBotGateway` for Firebase Hosting |

---

## 2. Saudi SERP Research — Observations

### SERP Observation Methodology

The following observations are based on direct web search analysis conducted on 2026-09-26, targeting Saudi Arabia + Arabic language queries. Each observation records what was actually found in search results.

### 2.1 "خدمات إدارية للشركات السعودية"

**Search intent:** Commercial — businesses seeking administrative outsourcing

**SERP composition observed:**
- Consulting firms (amersaudi.com, gludo.org) ranking with comprehensive service pages
- Law/compliance firms (melzem.sa) for related corporate services
- No freelance marketplace ranked for this specific query

**Competitor page patterns:**
- Long-form content covering: تأسيس، استشارات، هيكلة، حوكمة
- Service categorization into sub-sections
- Trust signals: Saudi company registration, team credentials

**Opportunity for Enala:**
- `/category/admin-services` can target this cluster with problem-led content
- Competitors are brick-and-mortar consulting firms, NOT marketplace platforms
- Unique angle: marketplace model with escrow + multiple seller competition

### 2.2 "محاسب عن بعد للشركات السعودية"

**Search intent:** Commercial/Transactional — strong hire intent

**SERP composition observed:**
- Dedicated accounting platforms: asl.sa, mohasby.sa, jadwasolutions.com, mohaseb.sa, muhasib.online
- Job platform: sabbar.com (employment listings)
- Consulting firm: quantasa.co
- Informational content about choosing remote accountants

**Key SERP patterns:**
- Pages structured as "what services are included + how to choose"
- Price transparency emphasized
- SOCPA certification mentioned as trust signal
- Saudi tax/zakat compliance as differentiator

**Opportunity for Enala:**
- `/category/finance-accounting` — Enala has actual remote accountant services listed
- Blog article opportunity: "كيف تختار محاسب عن بعد لشركتك" linking to finance category
- Trust differentiator: escrow protection vs direct freelancer hiring

### 2.3 "صياغة عقود تجارية السعودية"

**Search intent:** Commercial/Informational hybrid — seeking both knowledge and service

**SERP composition observed:**
- Legal educational content dominates
- Contract drafting fundamentals with Saudi law references
- نظام المعاملات المدنية، نظام الشركات referenced

**Competitor page patterns:**
- Comprehensive guides explaining contract elements
- Legal disclaimer presence
- Arabic-first with optional English

**Opportunity for Enala:**
- `/category/legal-governance` with real contract drafting services
- Blog content: "دليل صياغة العقود التجارية في السعودية" → links to legal category
- Existing services match: "إعداد وصياغة العقود بمختلف أنواعها"

### 2.4 "دراسة جدوى مشروع سعودي"

**Search intent:** Commercial — strong purchase intent for feasibility studies

**SERP composition observed:**
- Consulting firms: mada-consulting.com, mega-consultations.com, slsalah.com
- Financial platforms: wafeq.com, dafaters.sa, mazeed.com
- Informational: thiqqa.com
- Government: my.gov.sa, منشآت
- Price range mentioned: 3,000–50,000+ SAR

**Key SERP patterns:**
- Pricing transparency is a major content element
- Content structured: what → why → how much → how to choose provider
- "منشآت" (government SME support) mentioned as reference

**Opportunity for Enala:**
- Active services exist: "اعداد دراسات الجدوى الاقتصادية للمشاريع الصغيرة و المتوسطة"
- Price advantage: Enala services start from 2000 SAR
- Subcategory landing potential under `/category/finance-accounting`

### 2.5 "خدمات الموارد البشرية للشركات الصغيرة"

**Search intent:** Commercial — seeking HR outsourcing solutions

**SERP composition observed:**
- HRMS platforms: Yusr, Jisr, ZenHR (software solutions)
- HR outsourcing companies: TASC, Business Expert, HR360
- Government integration emphasis: قوى، مدد، التأمينات الاجتماعية

**Key SERP patterns:**
- Two-track results: software vs service providers
- Saudi government platform integration is a key qualifier
- Content structured: services offered → how to choose → pricing models

**Opportunity for Enala:**
- `/category/hr-services` — human services angle (not software)
- Differentiation: individual HR consultants vs enterprise HR firms
- Cross-link to `/category/e-services` for government platform support

### 2.6 "تأسيس جمعية أهلية سعودية"

**Search intent:** Informational/Commercial — seeking process knowledge + service

**SERP composition observed:**
- Government sources: ncnp.gov.sa (المركز الوطني), hrsd.gov.sa, my.gov.sa
- Legal services: rlawyer.org, tryadel.sa
- Process guides: rukn-services.com
- Key requirements: 10+ founders, Saudi nationality, electronic registration

**Key SERP patterns:**
- Step-by-step process content ranks well
- Government platforms are primary authority
- Service providers ranking alongside government sources

**Opportunity for Enala:**
- Multiple existing services: "تأسيس جمعية أهلية", "تأسيس الجمعيات الأهلية والحاضنات المؤسسية"
- Strong niche alignment — Enala has deep NPO service inventory
- Blog content: comprehensive guide linking to relevant services

### 2.7 "إسناد حكومي جمعيات سعودية"

**Search intent:** Commercial/Informational — NPOs seeking government contracts

**SERP composition observed:**
- Government sources: المركز الوطني، منصة اعتماد (etimad.sa)
- Process content: eligibility, tender preparation, تنافس platform
- NPO capacity building content

**Key SERP patterns:**
- Niche topic with limited marketplace coverage
- Government procurement platform (اعتماد) central
- "وحدة إسناد حكومي" as organizational requirement

**Opportunity for Enala:**
- `/category/project-management` directly matches
- Existing services: "نقل المعرفة في الإسناد الحكومي", "إعداد العرض الفني والمالي"
- VERY low competition from marketplace platforms
- This is Enala's strongest differentiator wedge

### 2.8 "حوكمة جمعيات أهلية معايير الامتثال"

**Search intent:** Informational/Commercial — NPOs needing compliance services

**SERP composition observed:**
- Government: المركز الوطني لتنمية القطاع غير الربحي
- Consulting: mdawa.sa
- Three assessment criteria dominate: الامتثال والالتزام، الشفافية والإفصاح، السلامة المالية

**Opportunity for Enala:**
- Existing services: "تقييم الحوكمة، الامتثال، والرقابة الداخلية", "الحوكمة والامتثال المؤسسي"
- Blog opportunity: explainer content on the three governance criteria
- Cross-link: legal-governance + financial-sustainability

### 2.9 "منصة خدمات مهنية للشركات السعودية"

**Search intent:** Commercial — platform discovery

**SERP composition observed:**
- Competitor platforms prominently ranked:
  - **بحر (bahr.sa)** — government-backed freelance platform
  - **مستقل (mostaql.com)** — largest Arabic freelance platform
  - **مرن (marn.io)** — hourly work platform
  - **خمسات** — micro-services
  - **نافع (Nafae)** — talent marketplace
- Content focuses on comparisons and recommendations

**Competitor positioning analysis:**
| Platform | Positioning | Enala differentiation |
|----------|------------|----------------------|
| بحر | Government-backed, general freelance | Enala: admin/professional niche + escrow + tax invoices |
| مستقل | Large project marketplace, pan-Arab | Enala: Saudi-focused, institutional admin services |
| مرن | Hourly on-site work | Enala: remote professional services marketplace |
| خمسات | Low-price micro-services | Enala: B2B professional quality + NPO focus |
| نافع | Talent marketplace | Enala: ready-made service catalog model |

**Critical observation:** No platform in the SERP is positioned as a **Saudi administrative & professional services marketplace with escrow + tax invoices**. This is Enala's unclaimed positioning.

### 2.10 "ضريبة القيمة المضافة خدمات محاسبية إقرار زكوي"

**Search intent:** Commercial/Informational — tax compliance services

**SERP composition observed:**
- Government: zatca.gov.sa (هيئة الزكاة والضريبة والجمارك)
- Accounting platforms and firms dominate
- Key topics: 15% VAT, registration thresholds (375,000/187,500 SAR), فوترة إلكترونية

**Opportunity for Enala:**
- Existing services: "خدمات ضريبة القيمة المضافة", "الاسترداد الضريبي", "محاسب عن بُعد"
- Very strong commercial intent with clear service match

---

## 3. Keyword Discovery & Clusters

### Cluster Structure

Each cluster maps to an existing or recommended Enala page. Keywords are grouped by intent and sorted by strategic priority.

### Cluster 1: Brand & Homepage (P1)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| إنالة | Navigational | `/` |
| منصة إنالة | Navigational | `/` |
| enalink | Navigational | `/` |
| خدمات إدارية ومهنية في السعودية | Commercial | `/` |
| سوق خدمات مهنية السعودية | Commercial | `/` |
| منصة خدمات بضمان مالي | Commercial | `/` |
| توظيف مستقلين إداريين | Commercial | `/` |
| خدمات بفاتورة ضريبية | Commercial | `/` |

**Search Volume:** Not available — requires Google Keyword Planner / Ahrefs / SEMrush validation.

### Cluster 2: Administrative Services (P1)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| خدمات إدارية وتنظيمية | Commercial | `/category/admin-services` |
| إسناد إداري للشركات | Commercial | `/category/admin-services` |
| خدمات إدارية للشركات الصغيرة | Commercial | `/category/admin-services` |
| مساعدة إدارية عن بعد | Commercial | `/category/admin-services` |
| سكرتارية عن بعد | Commercial | `/category/admin-services` |
| إدخال بيانات | Commercial | `/category/admin-services` (filter) |
| تنظيم ملفات رقمية | Commercial | `/category/admin-services` (filter) |
| تشخيص المشكلة الإدارية | Commercial | Service-level |

**SERP evidence:** Consulting firms dominate; no marketplace platform owns this term. Enala can differentiate with catalog + escrow model.

### Cluster 3: Finance & Accounting (P1)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| خدمات محاسبة للشركات | Commercial | `/category/finance-accounting` |
| محاسب عن بعد | Commercial/Transactional | `/category/finance-accounting` |
| محاسب عن بعد للشركات السعودية | Commercial | `/category/finance-accounting` |
| دراسة جدوى | Commercial | `/category/finance-accounting` (filter) |
| دراسة جدوى مشروع تكلفة | Commercial | `/category/finance-accounting` |
| إعداد القوائم المالية | Commercial | `/category/finance-accounting` |
| إقرار زكاة وضريبة | Commercial | `/category/finance-accounting` |
| خدمات ضريبة القيمة المضافة | Commercial | `/category/finance-accounting` |
| الاسترداد الضريبي للمنشآت | Commercial | Service-level |
| مراجعة القيود اليومية | Commercial | Service-level |
| استشارة مالية وضريبية | Commercial | `/category/finance-accounting` |
| إعداد التقارير المالية الشهرية | Commercial | Service-level |

**SERP evidence:** Strong competition from dedicated accounting platforms (asl.sa, mohasby.sa, jadwasolutions.com). Enala differentiates with marketplace choice + escrow.

### Cluster 4: Legal & Governance (P1)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| استشارات قانونية للشركات | Commercial | `/category/legal-governance` |
| صياغة عقود تجارية | Commercial | `/category/legal-governance` |
| صياغة عقد عمل سعودي | Commercial | `/category/legal-governance` |
| مراجعة عقود | Commercial | `/category/legal-governance` |
| حوكمة شركات | Commercial | `/category/legal-governance` |
| لوائح داخلية للشركات | Commercial | `/category/legal-governance` |
| كتابة سياسات ولوائح للجمعيات | Commercial | `/category/legal-governance` |
| حوكمة جمعيات أهلية | Commercial | `/category/legal-governance` |
| معايير الامتثال للجمعيات | Commercial/Informational | `/category/legal-governance` |
| تقييم الحوكمة والامتثال | Commercial | Service-level |

**SERP evidence:** Legal educational content + law firms dominate. Enala's "document preparation + consulting" angle avoids competing with licensed law firms.

### Cluster 5: E-Services / Government Platforms (P1)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| خدمات إلكترونية للمنشآت | Commercial | `/category/e-services` |
| معاملات إلكترونية للشركات | Commercial | `/category/e-services` |
| خدمات منصة قوى | Informational/Commercial | `/category/e-services` |
| تحديث بيانات قوى | Commercial | `/category/e-services` |
| خدمات أبشر أعمال | Informational/Commercial | `/category/e-services` |
| تفعيل ناجز أعمال | Commercial | Service-level |
| إصدار وكالات إلكترونية | Commercial | Service-level |

**SERP evidence:** Government platforms (qiwa.sa, absher) own informational intent. Enala can own "who will DO these tasks for me" commercial intent. Very strong KSA-exclusive wedge.

### Cluster 6: Project Management & Government Contracting (P1)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| إدارة مشاريع وإسناد | Commercial | `/category/project-management` |
| إسناد حكومي للجمعيات | Commercial | `/category/project-management` |
| إعداد كراسة شروط مناقصة | Commercial | `/category/project-management` |
| إعداد العرض الفني والمالي | Commercial | Service-level |
| تقارير إنجاز مشاريع | Commercial | `/category/project-management` |
| متابعة مشاريع حكومية | Commercial | `/category/project-management` |

**SERP evidence:** Extremely low marketplace competition. Government sources + niche consultants only. Enala has genuine service inventory for this cluster.

### Cluster 7: HR Services (P1)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| خدمات موارد بشرية | Commercial | `/category/hr-services` |
| شؤون موظفين | Commercial | `/category/hr-services` |
| هيكلة تنظيمية للشركات | Commercial | `/category/hr-services` |
| تصميم الهيكل التنظيمي | Commercial | Service-level |
| كتابة وصف وظيفي | Commercial | `/category/hr-services` (filter) |
| سياسات موارد بشرية | Commercial | `/category/hr-services` |
| استشارات HR | Commercial | `/category/hr-services` |

### Cluster 8: Marketing & Media (P2)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| خدمات تسويق رقمي | Commercial | `/category/marketing-media` |
| إدارة حسابات التواصل الاجتماعي | Commercial | `/category/marketing-media` |
| إدارة سوشيال ميديا للشركات | Commercial | `/category/marketing-media` |
| تصميم منشورات | Commercial | Service-level |
| إدارة حملات المؤثرين | Commercial | Service-level |
| كتابة محتوى تسويقي | Commercial | `/category/marketing-media` (filter) |

**SERP evidence:** High competition from dedicated marketing agencies (مسارب, Egessia, سكاي كلاود). Enala should compete selectively on admin-adjacent marketing for organizations, not broad "best digital marketing agency."

### Cluster 9: Financial Sustainability / NPO (P2)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| تنمية موارد مالية للجمعيات | Commercial | `/category/financial-sustainability` |
| جمع تبرعات للجمعيات الخيرية | Commercial | `/category/financial-sustainability` |
| كتابة مقترح تمويل | Commercial | `/category/financial-sustainability` |
| مقترح تمويل لجمعية خيرية | Commercial | `/category/financial-sustainability` |
| استدامة مالية للجمعيات | Commercial | `/category/financial-sustainability` |
| مشاريع منصة إحسان | Commercial | Service-level |
| هندسة مشاريع القطاع غير الربحي | Commercial | Service-level |
| قياس عمق الأثر | Commercial | Service-level |

**SERP evidence:** Niche moat territory. Government sources (بنك التنمية الاجتماعية, المركز الوطني) provide informational content. Enala owns the "marketplace for someone to DO this work for you" intent.

### Cluster 10: Training & Capacity Building (P2)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| تدريب وبناء قدرات | Commercial | `/category/training-capacity` |
| حقائب تدريبية جاهزة | Commercial | `/category/training-capacity` |
| دورات إدارية للموظفين | Commercial | `/category/training-capacity` |
| تدريب شخصي للعمل الحر | Commercial | Service-level |
| تطوير القيادات وأعضاء مجلس الإدارة | Commercial | Service-level |

### Cluster 11: Technology (P2)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| تطوير مواقع وأنظمة إدارية | Commercial | `/category/tech-info` |
| تحسين محركات البحث SEO | Commercial | `/category/tech-info` |
| فحص SEO مجاني | Commercial | Service-level |
| أتمتة تقارير | Commercial | `/category/tech-info` |

### Cluster 12: NPO Establishment & Operations (Cross-category)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| تأسيس جمعية أهلية | Informational/Commercial | Service-level (cross-link admin + legal) |
| متطلبات تأسيس جمعية أهلية | Informational | Blog |
| إصدار متجر إلكتروني للجمعيات | Commercial | Service-level |
| إعداد الخطة التنفيذية والتشغيلية | Commercial | Service-level |

**Strategic note:** This cross-category cluster is UNIQUE to Enala's market position. No competing marketplace has this depth of NPO service coverage.

### Cluster 13: Buyer Trust & Education (Informational → Commercial)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| كيف أشتري خدمة بضمان مالي | Informational | Blog / `/about` |
| الفرق بين الإسناد الإداري والتوظيف | Informational | Blog |
| فاتورة ضريبية للخدمات المهنية | Informational | Blog |
| الدفع الآجل للمنظمات | Commercial/Informational | Blog / `/about` |

### Cluster 14: Seller Acquisition (Informational)

| Keyword | Intent | Target Page |
|---------|--------|-------------|
| كيف أبيع خدماتي كمستقل في السعودية | Informational | Blog |
| منصات العمل الحر السعودية | Informational | Blog |
| وثيقة العمل الحر | Informational | Blog |

---

## 4. Arabic Search Behavior Analysis

### 4.1 Variation Analysis

Arabic search terms have significant morphological variations that affect intent and targeting:

| Variation Group | Different Intent? | Recommendation |
|----------------|-------------------|----------------|
| خدمة محاسبة / خدمات محاسبية / مكتب محاسبة | **Yes** — individual service vs catalog vs firm | "خدمات محاسبية" → category page; "محاسب عن بعد" → category; "مكتب محاسبة" → different intent (physical office) |
| صياغة عقود / كتابة عقد / نموذج عقد | **Yes** — service vs template | "صياغة عقود" → category; "نموذج عقد" → informational (template seeking) |
| دراسة جدوى / إعداد دراسة جدوى / نموذج دراسة جدوى | **Yes** — service vs DIY | "إعداد دراسة جدوى" → commercial; "نموذج" → informational |
| خدمات إدارية / إسناد إداري / مساعدة إدارية | **Partially** — same intent, different terminology | Target all on `/category/admin-services`; use secondary keywords |
| حوكمة / حوكمة شركات / حوكمة جمعيات | **Yes** — different target entities | Same category page, different FAQ/content sections |

### 4.2 Saudi-Specific Terminology

| Term | Meaning | Usage Context | SEO Relevance |
|------|---------|---------------|---------------|
| إسناد | Outsourcing/contracting (government context) | NPOs receiving government contracts | Very high — niche Enala term |
| قوى | Government HR platform | Business operations | High — e-services category |
| أبشر أعمال | Government interior ministry platform | Business visa/residence | High — e-services category |
| ناجز | Government justice platform | Legal procedures | High — e-services + legal |
| مقيم | Government platform for expat management | HR operations | Medium — e-services |
| نطاقات | Saudization classification system | HR compliance | Medium — HR category |
| وثيقة عمل حر | Freelance work permit | Seller-side | Medium — blog content |
| إحسان | Charitable donations platform | NPO fundraising | Medium — sustainability category |
| اعتماد | Government procurement platform | Government tenders | High — project-management |
| تنافس | NPO procurement platform | NPO purchasing | Medium — project-management |

### 4.3 Definite Article Variations (ال)

Arabic search behavior frequently varies between definite and indefinite forms:

- "خدمات إدارية" vs "الخدمات الإدارية" → Google treats these as near-synonyms
- **Recommendation:** Use the definite form (الخدمات الإدارية) in titles/H1s for formality, but include indefinite in descriptions/body for coverage

### 4.4 English/Arabic Code-Switching

In certain categories, English terms are commonly used even in Arabic searches:

| Category | English Terms Used | Impact |
|----------|-------------------|--------|
| Tech | SEO, ERP, CRM, API | Include as secondary keywords |
| HR | HR, KPIs, HRMS | Use in parentheses |
| Marketing | Social Media, Influencer | Use transliterated form |
| Finance | VAT, SOCPA, Escrow | Explain with Arabic equivalent |
| PM | PMO, PMP, Milestone | Niche — include sparingly |

---

## 5. Competitor Landscape — SERP Evidence

### VERIFIED DATA — What actually appears in SERPs

| Competitor | Observed in SERPs for | Page Type Ranking | Enala Differentiation |
|------------|----------------------|-------------------|----------------------|
| **بحر (bahr.sa)** | "منصة خدمات مهنية", "عمل حر السعودية" | Platform homepage, about | Enala: admin/professional niche with escrow + catalog model |
| **مستقل (mostaql.com)** | "منصة خدمات مهنية", project-based queries | Category pages, how-it-works | Enala: Saudi-focused, ready-made service catalog vs project bidding |
| **خمسات** | "خدمات مصغرة" queries | Service listings | Enala: higher-value B2B services, not $5 gigs |
| **asl.sa** | "محاسب عن بعد" | Service/landing pages | Enala: marketplace with multiple accountants competing |
| **mohasby.sa** | "خدمات محاسبية" | Service pages | Same differentiation as asl.sa |
| **jadwasolutions.com** | "محاسب عن بعد" | Service pages | Enala: broader service range beyond accounting |
| **amersaudi.com** | "خدمات إدارية للشركات" | Company service pages | Enala: marketplace flexibility vs single firm |
| **ncnp.gov.sa** | NPO governance, establishment | Government info pages | Enala: service delivery, not just information |

### DATA REQUIRING EXTERNAL VALIDATION

The following cannot be determined without tool access:

- Competitor domain authority / rating
- Competitor organic traffic estimates
- Competitor keyword counts and rankings
- Competitor backlink profiles

**Required tools:** Ahrefs, SEMrush, or similar.

---

## 6. Saudi Local SEO Assessment

### 6.1 City Modifier Analysis

Based on SERP observations, city modifiers have meaningful search intent for specific categories ONLY:

| City Modifier | Relevant Categories | SERP Evidence | Recommendation |
|--------------|-------------------|---------------|----------------|
| الرياض | Logistics, on-site training | Some SERPs show local results | Only if Enala has verified local sellers |
| جدة | Logistics, on-site training | Same pattern | Same condition |
| الدمام/الخبر | Logistics | Limited | Not yet |
| مكة/المدينة | None observed for admin services | — | No |

### 6.2 City Page Recommendation

**DO NOT create city-specific landing pages at this time.**

Reasons:
1. Enala services are primarily remote/digital
2. No inventory verification per city
3. Risk of thin doorway pages
4. Google's Helpful Content Update penalizes location-spam
5. SERP evidence does not show marketplace platforms ranking for city + service queries

**Exception:** If Enala later adds verified location-based service delivery (e.g., on-site training in Riyadh), create ONE well-supported page with real inventory, not templated duplicates.

---

## 7. Content Gaps

### 7.1 Gaps vs. Current Site (Updated from v1 KEYWORD-MAP)

| Gap | What Users Search For | What Google Currently Ranks | Why Enala Can Win | Connect To |
|-----|----------------------|---------------------------|-------------------|------------|
| **NPO services hub** | تأسيس جمعية + حوكمة + إسناد + استدامة | Government info pages + law firms | Enala has 15+ NPO-specific services across categories | All categories |
| **Tax & zakat services** | إقرار ضريبي + زكاة + استرداد ضريبي + فاتورة إلكترونية | Accounting platforms + ZATCA | Real services exist on Enala; marketplace model offers choice | `/category/finance-accounting` |
| **Government e-services execution** | "من ينجز لي معاملة قوى" / "تحديث ناجز" | Platform official docs only | Enala sellers actually DO these tasks; no other marketplace covers this | `/category/e-services` |
| **Feasibility study marketplace** | دراسة جدوى مشروع سعودي | Consulting firms at 3,000+ SAR | Enala has competitive pricing + multiple providers | `/category/finance-accounting` |
| **Contract drafting service** | صياغة عقد تجاري / عقد عمل | Law firm content pages | Enala has legal service providers offering this directly | `/category/legal-governance` |
| **Remote accounting comparison** | محاسب عن بعد للشركات | Dedicated accounting platforms | Enala = marketplace with comparison, escrow, reviews | `/category/finance-accounting` |
| **NPO proposal writing** | كتابة مقترح تمويل لجمعية | Educational content only | Enala has actual "هندسة مشاريع القطاع غير الربحي" services | `/category/financial-sustainability` |

### 7.2 Content NOT to Create

- ❌ Generic "ريادة الأعمال" motivational content
- ❌ City × category grid pages (الرياض × محاسبة, جدة × إدارية, etc.)
- ❌ "أفضل من مستقل/خمسات" comparison spam
- ❌ Copied government platform documentation
- ❌ Empty subcategory pages without services
- ❌ English-only content for Arabic search terms

### 7.3 Recommended New Blog Content (priority order)

| # | Topic | Primary Keyword Direction | Intent | Links To |
|---|-------|--------------------------|--------|----------|
| 1 | دليل خدمات الجمعيات الأهلية في السعودية | خدمات الجمعيات الأهلية | Informational → Commercial | All NPO-related services |
| 2 | كيف تختار محاسب عن بعد لشركتك السعودية | محاسب عن بعد للشركات | Informational → Commercial | `/category/finance-accounting` |
| 3 | الفرق بين الإسناد الإداري والتوظيف الدائم | إسناد إداري vs توظيف | Informational | `/category/admin-services` |
| 4 | دليل الإسناد الحكومي للجمعيات | إسناد حكومي جمعيات | Informational → Commercial | `/category/project-management` |
| 5 | كيف تعد مقترح تمويل ناجح لجمعيتك | كتابة مقترح تمويل جمعية | Informational → Commercial | `/category/financial-sustainability` |
| 6 | دليل معايير حوكمة الجمعيات الأهلية | حوكمة جمعيات أهلية معايير | Informational → Commercial | `/category/legal-governance` |
| 7 | دليل ضريبة القيمة المضافة والزكاة للمنشآت | ضريبة القيمة المضافة إقرار زكوي | Informational | `/category/finance-accounting` |

---

## 8. Data Requiring External Validation

### 8.1 Search Volume Data

All keyword clusters in this document require search volume validation. **No volumes were fabricated.**

| Data Point | Required Tool | Priority |
|-----------|---------------|----------|
| Search volume for all primary keywords | Google Keyword Planner (SA geo, Arabic) | Immediate |
| Keyword difficulty scores | Ahrefs or SEMrush | High |
| CPC data for commercial keywords | Google Keyword Planner | Medium |
| Related keyword suggestions | Google Keyword Planner / Ahrefs | High |
| Trending search patterns | Google Trends (SA) | Medium |

### 8.2 Ranking & Traffic Data

| Data Point | Required Tool | Priority |
|-----------|---------------|----------|
| Enala current rankings | Google Search Console | Immediate |
| Enala impressions/clicks by query | Google Search Console | Immediate |
| Competitor domain authority | Ahrefs / SEMrush | Medium |
| Competitor organic traffic estimates | Ahrefs / SEMrush | Low |
| Backlink profiles | Ahrefs | Low |

### 8.3 Post-Implementation Validation

| Check | Tool | When |
|-------|------|------|
| Title/description indexation | Google Search Console | 2-4 weeks post-change |
| Keyword cannibalization detection | Google Search Console + Ahrefs | Monthly |
| Category page impressions vs. service page | Google Search Console | Monthly |
| Featured snippet opportunities | Manual SERP check | Monthly |
| FAQ schema appearance | Google Rich Results Test | Per change |
| Sitemap coverage/errors | Google Search Console | Weekly |

---

## Appendix: Research Sources

| Source Type | Sources Used |
|-----------|-------------|
| Codebase files | `App.jsx`, `seoConfig.js`, `serviceData.js`, `sitemap.xml`, `SEO-AUDIT.md`, `KEYWORD-MAP.md` (v1), `AEO-TOPICAL-MAP.md` |
| Live SERP analysis | 12 keyword groups searched via web search (2026-09-26) |
| SERP result pages | amersaudi.com, melzem.sa, gludo.org, asl.sa, mohasby.sa, jadwasolutions.com, mohaseb.sa, muhasib.online, sabbar.com, quantasa.co, ncnp.gov.sa, hrsd.gov.sa, my.gov.sa, bahr.sa, mostaql.com, waffyapp.com, mtahd.sa, zatca.gov.sa, mdawa.sa |
| No fabricated data | All metrics marked as requiring external validation |

---

*This document is the research phase. No code, metadata, or content was modified. The next phase (SEO Implementation) will consume this document and `KEYWORD-MAP.md` as the source of truth.*
