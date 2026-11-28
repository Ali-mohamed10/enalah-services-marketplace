import fs from "fs";
import path from "path";
import process from "node:process";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log("🔍 ===================================================");
console.log("       STARTING SEO & SITEMAP VALIDATION TEST");
console.log("=====================================================\n");

let passed = 0;
let warnings = 0;
let failed = 0;

function assert(condition, message, warnOnly = false) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else if (warnOnly) {
    console.warn(`⚠️ WARN: ${message}`);
    warnings++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failed++;
  }
}

// 1. Check sitemap.xml in dist and public
const publicSitemap = path.resolve(__dirname, "../public/sitemap.xml");
const distSitemap = path.resolve(__dirname, "../dist/sitemap.xml");

assert(fs.existsSync(publicSitemap), "public/sitemap.xml exists");
assert(fs.existsSync(distSitemap), "dist/sitemap.xml exists");

if (fs.existsSync(publicSitemap)) {
  const content = fs.readFileSync(publicSitemap, "utf8");
  assert(content.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), "XML declaration header present");
  assert(content.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'), "Google Images xmlns schema declared");
  assert(content.includes("<urlset") && content.includes("</urlset>"), "Valid urlset tags");

  // Count URLs and Images
  const urlCount = (content.match(/<url>/g) || []).length;
  const imageCount = (content.match(/<image:image>/g) || []).length;
  const lastmodCount = (content.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g) || []).length;

  console.log(`\n📊 Sitemap Metrics:`);
  console.log(`   - Total URLs indexed: ${urlCount}`);
  console.log(`   - Total Google Images (<image:image>): ${imageCount}`);
  console.log(`   - Valid <lastmod> date tags: ${lastmodCount}\n`);

  assert(urlCount > 200, `Rich URL index count (${urlCount} URLs)`);
  assert(imageCount > 50, `Substantial Google Images indexed (${imageCount} images)`);
  assert(lastmodCount === urlCount, `Every single URL has a valid W3C YYYY-MM-DD <lastmod> date`);

  // Check that there are no raw unescaped ampersands or invalid characters
  const invalidAmpersand = content.match(/&(?!(amp|lt|gt|quot|apos);)/);
  assert(!invalidAmpersand, "No unescaped ampersands in XML");
}

// 2. Check robots.txt
const robotsPath = path.resolve(__dirname, "../public/robots.txt");
assert(fs.existsSync(robotsPath), "public/robots.txt exists");
if (fs.existsSync(robotsPath)) {
  const robots = fs.readFileSync(robotsPath, "utf8");
  assert(robots.includes("User-agent: Googlebot-Image"), "Googlebot-Image user-agent block declared");
  assert(robots.includes("Allow: /*.webp"), "WebP image extension crawling allowed");
  assert(robots.includes("Sitemap: https://enalink.sa/sitemap.xml"), "Primary sitemap reference declared");
  assert(
    robots.includes("Sitemap: https://enalink.sa/sitemap-live.xml"),
    "Same-domain live sitemap reference declared",
  );
  assert(robots.includes("Disallow: /notifications"), "Notifications path disallowed");
  assert(robots.includes("Disallow: /search"), "Search results path disallowed");
}

// 3. Check og-image assets
const ogSvg = path.resolve(__dirname, "../public/og-image.svg");
const ogPng = path.resolve(__dirname, "../public/og-image.png");
const ogJpg = path.resolve(__dirname, "../public/og-image.jpg");
assert(fs.existsSync(ogSvg), "public/og-image.svg exists");
assert(fs.existsSync(ogPng), "public/og-image.png exists");
assert(fs.existsSync(ogJpg), "public/og-image.jpg exists");

if (fs.existsSync(ogPng)) {
  const pngMagic = fs.readFileSync(ogPng).subarray(0, 8).toString("hex");
  assert(pngMagic === "89504e470d0a1a0a", "og-image.png is a valid PNG (correct magic bytes)");
}
if (fs.existsSync(ogJpg)) {
  const jpgMagic = fs.readFileSync(ogJpg).subarray(0, 2).toString("hex");
  assert(jpgMagic === "ffd8", "og-image.jpg is a valid JPEG");
}
// 4. Check vercel.json in payment gateway
const vercelConfigPath = path.resolve(__dirname, "../marketplace-payment-gateway-main/vercel.json");
assert(fs.existsSync(vercelConfigPath), "marketplace-payment-gateway-main/vercel.json exists");
if (fs.existsSync(vercelConfigPath)) {
  const vercelJson = JSON.parse(fs.readFileSync(vercelConfigPath, "utf8"));
  const hasSitemapBuild = vercelJson.builds?.some((b) => b.src === "api/sitemap.js");
  const hasSitemapRoute = vercelJson.routes?.some((r) => r.dest === "/api/sitemap.js");
  const hasPrerenderBuild = vercelJson.builds?.some((b) => b.src === "api/prerender.js");
  const hasPrerenderRoute = vercelJson.routes?.some((r) => r.dest === "/api/prerender.js");

  assert(hasSitemapBuild, "Vercel builds includes api/sitemap.js");
  assert(hasSitemapRoute, "Vercel routes includes /api/sitemap.xml");
  assert(hasPrerenderBuild, "Vercel builds includes api/prerender.js");
  assert(hasPrerenderRoute, "Vercel routes includes /api/prerender");
}

// 5. Test Schema Generators (Unit Test)
const seoConfigPath = path.resolve(__dirname, "../src/data/seoConfig.js");
assert(fs.existsSync(seoConfigPath), "src/data/seoConfig.js exists");

if (fs.existsSync(seoConfigPath)) {
  const {
    generateFAQSchema,
    generateItemListSchema,
    generateBreadcrumbSchema,
    generateServiceSchema,
    generatePersonSchema,
    normalizeCanonicalPath,
    buildAbsoluteUrl,
    resolvePublicImageUrl,
    defaultOgImage,
  } = await import("../src/data/seoConfig.js");

  // FAQ Schema Test
  const testFaqs = [{ question: "سؤال 1", answer: "جواب 1" }];
  const faqSchema = generateFAQSchema(testFaqs);
  assert(faqSchema?.["@type"] === "FAQPage", "generateFAQSchema outputs valid FAQPage type");
  assert(faqSchema?.mainEntity?.length === 1, "generateFAQSchema maps questions correctly");

  // ItemList Schema Test
  const testServices = [{ id: "srv1", title: "خدمة محاسبة", coverImageUrl: "https://enalink.sa/img.png" }];
  const itemListSchema = generateItemListSchema(testServices, "المحاسبة", "/category/finance");
  assert(itemListSchema?.["@type"] === "ItemList", "generateItemListSchema outputs valid ItemList type");
  assert(itemListSchema?.itemListElement?.length === 1, "generateItemListSchema lists elements with positions");

  // Breadcrumb Schema Test
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "الرئيسية", url: "/" },
    { name: "التصنيفات", url: "/categories" },
  ]);
  assert(breadcrumbSchema?.["@type"] === "BreadcrumbList", "generateBreadcrumbSchema outputs valid BreadcrumbList");
  assert(breadcrumbSchema?.itemListElement?.[0]?.item === "https://enalink.sa/", "generateBreadcrumbSchema prepends siteBaseUrl");

  // Service Schema Test — Service only; AggregateRating only with real counts
  const serviceSchema = generateServiceSchema(
    { id: "123", title: "دراسة جدوى", price: "500", rating: 5, ratingsCount: 10 },
    { name: "علي محمد", username: "ali" }
  );
  assert(serviceSchema?.["@type"] === "Service", "generateServiceSchema uses Service type only");
  assert(serviceSchema?.aggregateRating?.ratingValue === "5.0", "generateServiceSchema includes AggregateRating when count > 0");
  assert(serviceSchema?.offers?.price === "500", "generateServiceSchema Offer uses real price");

  const serviceNoRating = generateServiceSchema(
    { id: "124", title: "خدمة بلا تقييم", price: 100 },
    { username: "ali", name: "علي" }
  );
  assert(!serviceNoRating?.aggregateRating, "generateServiceSchema omits AggregateRating without review count");

  const serviceNoPrice = generateServiceSchema(
    { id: "125", title: "خدمة بلا سعر" },
    { username: "ali", name: "علي" }
  );
  assert(!serviceNoPrice?.offers, "generateServiceSchema omits Offer without finite price");

  // Person Schema Test
  const personSchema = generatePersonSchema({ fullName: "علي محمد", username: "ali", jobTitle: "مستشار مالي" });
  assert(personSchema?.["@type"] === "Person", "generatePersonSchema outputs valid Person type");
  assert(!personSchema?.worksFor, "generatePersonSchema does NOT claim independent freelancers work for Enalah");

  // ProfilePage Schema Test
  const { generateProfilePageSchema, categorySeoData } = await import("../src/data/seoConfig.js");
  const profilePageSchema = generateProfilePageSchema(
    { fullName: "علي محمد", username: "ali", jobTitle: "مستشار مالي" },
    [{ id: "s1", title: "استشارة مالية", price: 200, category: "المالية والمحاسبة" }]
  );
  assert(profilePageSchema?.["@type"] === "ProfilePage", "generateProfilePageSchema outputs valid ProfilePage type");
  assert(profilePageSchema?.mainEntity?.["@type"] === "Person", "ProfilePage mainEntity is Person");
  assert(Array.isArray(profilePageSchema?.mainEntity?.makesOffer), "ProfilePage includes makesOffer services array");
  assert(profilePageSchema?.mainEntity?.makesOffer?.[0]?.["@type"] === "Service", "makesOffer item is valid Service");

  const { generateWebSiteSchema, generateOrganizationSchema, generateAboutPageSchema, generateWebPageSchema } =
    await import("../src/data/seoConfig.js");
  assert(generateWebSiteSchema()?.["@type"] === "WebSite", "generateWebSiteSchema outputs WebSite");
  assert(
    !generateWebSiteSchema()?.potentialAction,
    "generateWebSiteSchema omits SearchAction (/search is noindex)",
  );
  const orgSchema = generateOrganizationSchema();
  assert(orgSchema?.["@type"] === "Organization", "generateOrganizationSchema outputs Organization");
  assert(orgSchema?.taxID === "312852606400003", "Organization schema contains verified Saudi taxID");
  assert(orgSchema?.legalName === "شركة إنالة الإدارية", "Organization schema contains verified legalName");
  assert(!orgSchema?.contactPoint?.availableLanguage?.includes("en"), "Organization schema does not claim unprovided English support");

  const aboutSchema = generateAboutPageSchema();
  assert(aboutSchema?.["@type"] === "AboutPage", "generateAboutPageSchema outputs AboutPage");
  assert(aboutSchema?.mainEntity?.["@type"] === "Organization", "AboutPage mainEntity is Organization");
  assert(fs.existsSync(path.resolve(__dirname, "../src/Pages/AboutPage.jsx")), "src/Pages/AboutPage.jsx exists");
  const appSrcForAbout = fs.readFileSync(path.resolve(__dirname, "../src/App.jsx"), "utf8");
  assert(appSrcForAbout.includes('path="about"'), "App.jsx registers /about route");

  // Category Entities Semantic Richness Test
  const categoryKeys = Object.keys(categorySeoData);
  assert(categoryKeys.length >= 11, `All 11+ categories present in categorySeoData (found ${categoryKeys.length})`);
  const allCategoriesHaveFaqs = categoryKeys.every(k => Array.isArray(categorySeoData[k].faqs) && categorySeoData[k].faqs.length >= 3);
  assert(allCategoriesHaveFaqs, "All categories have at least 3 comprehensive FAQs");
  const allCategoriesHaveIntro = categoryKeys.every(k => 
    typeof categorySeoData[k].intro === "string" && categorySeoData[k].intro.length > 50
  );
  assert(allCategoriesHaveIntro, "All categories define rich definition-first intro for answer engines");

  // Category Guide Structured Content Test (AEO Architecture)
  const allCategoriesHaveGuide = categoryKeys.every(k => {
    const g = categorySeoData[k].guide;
    return (
      g &&
      typeof g.meaning === "string" &&
      Array.isArray(g.includedServices) && g.includedServices.length >= 3 &&
      Array.isArray(g.targetAudience) && g.targetAudience.length >= 3 &&
      Array.isArray(g.professionals) && g.professionals.length >= 3 &&
      Array.isArray(g.howToChoose) && g.howToChoose.length >= 3
    );
  });
  assert(allCategoriesHaveGuide, "All 13 categories define complete, differentiated guide data (meaning, services, audience, pros, howToChoose)");

  // Reusable AEO Components Test
  const serviceAnswerSectionPath = path.resolve(__dirname, "../src/Components/ServiceDetails/ServiceAnswerSection.jsx");
  const categoryGuideSectionPath = path.resolve(__dirname, "../src/Pages/Category/CategoryGuideSection.jsx");
  assert(fs.existsSync(serviceAnswerSectionPath), "src/Components/ServiceDetails/ServiceAnswerSection.jsx exists");
  assert(fs.existsSync(categoryGuideSectionPath), "src/Pages/Category/CategoryGuideSection.jsx exists");

  const serviceDetailsSrc = fs.readFileSync(path.resolve(__dirname, "../src/Pages/Service/ServiceDetails.jsx"), "utf8");
  assert(serviceDetailsSrc.includes("ServiceAnswerSection"), "ServiceDetails.jsx integrates ServiceAnswerSection");

  const categoryPageSrc = fs.readFileSync(path.resolve(__dirname, "../src/Pages/Category/CategoryPage.jsx"), "utf8");
  assert(categoryPageSrc.includes("CategoryGuideSection"), "CategoryPage.jsx integrates CategoryGuideSection");

  assert(
    generateWebPageSchema({ name: "اختبار", path: "/" })?.["@type"] === "WebPage",
    "generateWebPageSchema outputs WebPage",
  );

  const indexHtml = fs.readFileSync(path.resolve(__dirname, "../index.html"), "utf8");
  assert(!indexHtml.includes("SearchAction"), "index.html WebSite JSON-LD has no SearchAction");

  const prerenderSrc = fs.readFileSync(
    path.resolve(__dirname, "../marketplace-payment-gateway-main/api/prerender.js"),
    "utf8",
  );
  assert(
    !prerenderSrc.includes('["Service", "Product"]') && !prerenderSrc.includes("Service\", \"Product\""),
    "prerender.js does not dual-type Service+Product",
  );
  assert(!prerenderSrc.includes('price || "0"'), "prerender.js does not invent Offer price 0");
  assert(prerenderSrc.includes("noIndex"), "prerender.js supports noIndex robots for 404s");
  assert(
    prerenderSrc.includes("ProfilePage"),
    "prerender.js renders ProfilePage schema for seller profiles",
  );
  assert(
    prerenderSrc.includes("312852606400003"),
    "prerender.js carries verified Saudi taxID in Organization schema",
  );
  assert(
    prerenderSrc.includes("مقدمو الخدمات"),
    "prerender.js uses 'مقدمو الخدمات' in profile breadcrumbs",
  );
  assert(
    prerenderSrc.includes("ما المخرجات التي سيتسلمها المشتري؟"),
    "prerender.js includes Answer-First deliverables question for bots",
  );
  assert(
    prerenderSrc.includes("كيف يتم تنفيذ الخدمة وضمان الحقوق؟"),
    "prerender.js includes Answer-First escrow guarantee question for bots",
  );
  assert(
    prerenderSrc.includes("حلول الموارد البشرية للشركات") ||
      prerenderSrc.includes("CATEGORY_SEO"),
    "prerender.js carries category SEO aligned with React config",
  );

  const genSitemapSrc = fs.readFileSync(
    path.resolve(__dirname, "generate-sitemap.js"),
    "utf8",
  );
  const apiSitemapSrc = fs.readFileSync(
    path.resolve(__dirname, "../marketplace-payment-gateway-main/api/sitemap.js"),
    "utf8",
  );
  assert(
    genSitemapSrc.includes("isSitemapEligibleService"),
    "build sitemap uses shared eligibility helper",
  );
  assert(
    apiSitemapSrc.includes("isSitemapEligibleService"),
    "API sitemap uses shared eligibility helper",
  );
  assert(
    !genSitemapSrc.includes('{ path: "category/Other"'),
    "build sitemap does not hardcode empty Other category",
  );
  assert(
    !apiSitemapSrc.includes('{ path: "category/Other"'),
    "API sitemap does not hardcode empty Other category",
  );

  const firebaseJson = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, "../firebase.json"), "utf8"),
  );
  const rewriteSources = (firebaseJson.hosting?.rewrites || []).map((r) => r.source);
  assert(
    rewriteSources.includes("/service/**") &&
      rewriteSources.includes("/user/**") &&
      rewriteSources.includes("/category/**"),
    "firebase.json rewrites commercial paths to seoBotGateway",
  );
  assert(
    rewriteSources.includes("/sitemap-live.xml"),
    "firebase.json rewrites sitemap-live.xml to sitemapLiveProxy",
  );
  assert(
    fs.existsSync(path.resolve(__dirname, "../functions/index.js")),
    "functions/index.js bot gateway exists",
  );
  const functionsSrc = fs.readFileSync(
    path.resolve(__dirname, "../functions/index.js"),
    "utf8",
  );
  assert(
    functionsSrc.includes("exports.sitemapLiveProxy"),
    "functions export sitemapLiveProxy",
  );

  const postDetailsSrc = fs.readFileSync(
    path.resolve(__dirname, "../src/Pages/Community/PostDetails.jsx"),
    "utf8",
  );
  assert(postDetailsSrc.includes("<h1"), "PostDetails success path includes an H1");

  const { sanitizeJsonLd, serializeJsonLd } = await import("../src/utils/structuredData.js");
  assert(
    sanitizeJsonLd({ "@type": "Thing", name: "x", empty: undefined })?.empty === undefined,
    "sanitizeJsonLd strips undefined",
  );
  assert(typeof serializeJsonLd({ "@type": "Thing", name: "x" }) === "string", "serializeJsonLd returns JSON string");

  assert(normalizeCanonicalPath("/service/abc/") === "/service/abc", "normalizeCanonicalPath strips trailing slash");
  assert(normalizeCanonicalPath("service/abc?x=1") === "/service/abc", "normalizeCanonicalPath strips query");
  assert(buildAbsoluteUrl("/user/ali") === "https://enalink.sa/user/ali", "buildAbsoluteUrl prefixes production domain");
  assert(resolvePublicImageUrl("data:image/png;base64,xxx") === null, "resolvePublicImageUrl rejects data URIs");
  assert(defaultOgImage.endsWith("/og-image.jpg"), "default OG image uses compressed JPG");

  const { normalizePublicPathname, resolveCategoryFromService, LEGACY_PUBLIC_REDIRECTS } =
    await import("../src/utils/routingSeo.js");

  assert(
    normalizePublicPathname("/category/hr-services/") === "/category/hr-services",
    "normalizePublicPathname strips trailing slash",
  );
  assert(
    LEGACY_PUBLIC_REDIRECTS["/all-services"] === "/category/all-services",
    "legacy /all-services maps to category route",
  );
  assert(
    normalizePublicPathname("/all-services") === "/category/all-services",
    "normalizePublicPathname applies legacy redirect",
  );
  assert(
    resolveCategoryFromService({ mainCategory: "المالية والمحاسبة" }).path ===
      "/category/finance-accounting",
    "resolveCategoryFromService maps Arabic mainCategory to route",
  );

  // 12. Structured Q&A Content & Schema Architecture Validation
  const {
    QUESTION_CLASSES,
    PLATFORM_QA_DATA,
    HOME_FAQS_DATA,
    FAQ_TOPIC_TABS,
    REJECTED_QUESTIONS,
  } = await import("../src/data/platformQnA.js");

  assert(
    QUESTION_CLASSES.A &&
      QUESTION_CLASSES.B &&
      QUESTION_CLASSES.C &&
      QUESTION_CLASSES.D &&
      QUESTION_CLASSES.E &&
      QUESTION_CLASSES.F,
    "QUESTION_CLASSES contains all 6 classification buckets (A through F)",
  );

  assert(
    Array.isArray(PLATFORM_QA_DATA) && PLATFORM_QA_DATA.length >= 15,
    `PLATFORM_QA_DATA contains comprehensive verified questions (${PLATFORM_QA_DATA.length} questions)`,
  );

  assert(
    PLATFORM_QA_DATA.every(
      (q) =>
        q.question &&
        q.answer &&
        q.topic &&
        ["A", "B", "C", "D", "E", "F"].includes(q.classCode),
    ),
    "Every question has a verified question, answer, topic, and valid classification code",
  );

  assert(
    Array.isArray(HOME_FAQS_DATA) && HOME_FAQS_DATA.length === 6,
    "HOME_FAQS_DATA contains exactly 6 selected questions matching home grid",
  );

  assert(
    Array.isArray(REJECTED_QUESTIONS) && REJECTED_QUESTIONS.length >= 4,
    `REJECTED_QUESTIONS includes documented rationale for excluded queries (${REJECTED_QUESTIONS.length} rejected questions)`,
  );

  assert(
    LEGACY_PUBLIC_REDIRECTS["/faq"] === "/faqs",
    "LEGACY_PUBLIC_REDIRECTS normalizes /faq to canonical /faqs",
  );

  assert(
    fs.existsSync(path.resolve(__dirname, "../src/Components/Common/QA/AnswerSection.jsx")),
    "src/Components/Common/QA/AnswerSection.jsx component exists",
  );
  assert(
    fs.existsSync(path.resolve(__dirname, "../src/Components/Common/QA/QuestionList.jsx")),
    "src/Components/Common/QA/QuestionList.jsx component exists",
  );
  assert(
    fs.existsSync(path.resolve(__dirname, "../src/Components/Common/QA/FAQSection.jsx")),
    "src/Components/Common/QA/FAQSection.jsx component exists",
  );
  assert(
    fs.existsSync(path.resolve(__dirname, "../src/Pages/FAQsPage.jsx")),
    "src/Pages/FAQsPage.jsx page exists",
  );
  assert(
    fs.existsSync(path.resolve(__dirname, "../docs/seo/AEO-QA-IMPLEMENTATION.md")),
    "docs/seo/AEO-QA-IMPLEMENTATION.md documentation exists",
  );

  const appSrc = fs.readFileSync(path.resolve(__dirname, "../src/App.jsx"), "utf8");
  assert(appSrc.includes('path="faqs"'), "App.jsx registers /faqs route");
  assert(appSrc.includes('path="faq"'), "App.jsx registers /faq redirect");

  const serviceAnswerSrc = fs.readFileSync(
    path.resolve(__dirname, "../src/Components/ServiceDetails/ServiceAnswerSection.jsx"),
    "utf8",
  );
  assert(
    !serviceAnswerSrc.includes('"@type": "QAPage"') &&
      !serviceAnswerSrc.includes('"@type": "FAQPage"'),
    "ServiceAnswerSection avoids QAPage and FAQPage schema abuse on service pages",
  );
}

console.log("\n=====================================================");
console.log(`TEST SUMMARY: ${passed} Passed | ${warnings} Warnings | ${failed} Failed`);
console.log("=====================================================\n");

if (failed > 0) {
  process.exit(1);
}
