import { lazy, Suspense } from "react";
import PromoBanner from "../Components/Home/PromoBanner";
import HeroSection from "../Components/Home/HeroSection";
import SEO from "../Components/SEO/SEO";
import {
  pagesSeoConfig,
  generateFAQSchema,
  generateWebPageSchema,
  generateOrganizationSchema,
  generateWebSiteSchema,
} from "../data/seoConfig";
import { HOME_FAQS_DATA } from "../data/faqsData";

// Lazy load everything below the fold
const CategoriesSection = lazy(
  () => import("../Components/Home/CategoriesSection"),
);
const FeaturedServicesSection = lazy(
  () => import("../Components/Home/FeaturedServicesSection"),
);
const VerifiedTrustSection = lazy(
  () => import("../Components/Home/VerifiedTrustSection"),
);
const WhyChooseUsSection = lazy(
  () => import("../Components/Home/WhyChooseUsSection"),
);
const CallToActionFooter = lazy(
  () => import("../Components/Home/CallToActionFooter"),
);
// const HomeCommunitySection = lazy(() => import("../Components/Home/HomeCommunitySection"));
const TwitterTestimonials = lazy(
  () => import("../Components/Home/TwitterTestimonials"),
);
const TwitterNews = lazy(() => import("../Components/Home/TwitterNews"));
const FAQs = lazy(() => import("../Components/Home/FAQs"));

/** Minimal skeleton placeholder to avoid CLS while lazy sections load */
const SectionSkeleton = ({ height = "200px" }) => (
  <div
    style={{ minHeight: height, background: "#f8fafc" }}
    aria-hidden="true"
  />
);

/**
 * Home structured data represents:
 * - Organization: Enalah entity with official business data
 * - WebSite: Enalah marketplace
 * - WebPage: Homepage
 * - FAQPage: Real matching questions from HOME_FAQS_DATA
 */
const homeStructuredData = [
  generateOrganizationSchema(),
  generateWebSiteSchema(),
  generateWebPageSchema({
    name: pagesSeoConfig.home.title,
    description: pagesSeoConfig.home.description,
    path: "/",
  }),
  generateFAQSchema(HOME_FAQS_DATA),
].filter(Boolean);

export default function Home() {
  return (
    <div className="w-full overflow-x-hidden">
      <SEO
        title={pagesSeoConfig.home.title}
        description={pagesSeoConfig.home.description}
        keywords={pagesSeoConfig.home.keywords}
        canonicalUrl="/"
        structuredData={homeStructuredData}
      />
      {/* Promotional Banner with discount code & money-back guarantee */}
      <PromoBanner />

      {/* === ABOVE FOLD — eagerly rendered === */}
      <HeroSection />

      {/* === BELOW FOLD — lazy loaded === */}
      <Suspense fallback={<SectionSkeleton height="400px" />}>
        <CategoriesSection />
      </Suspense>

      <Suspense fallback={<SectionSkeleton height="500px" />}>
        <FeaturedServicesSection />
      </Suspense>

      <Suspense fallback={<SectionSkeleton height="450px" />}>
        <VerifiedTrustSection />
      </Suspense>

      <Suspense fallback={<SectionSkeleton height="300px" />}>
        <WhyChooseUsSection />
      </Suspense>

      <Suspense fallback={<SectionSkeleton height="500px" />}>
        <TwitterTestimonials />
      </Suspense>

      <Suspense fallback={<SectionSkeleton height="200px" />}>
        <CallToActionFooter />
      </Suspense>

      {/* <Suspense fallback={<SectionSkeleton height="400px" />}>
        <HomeCommunitySection />
      </Suspense> */}

      <Suspense fallback={<SectionSkeleton height="400px" />}>
        <TwitterNews />
      </Suspense>

      <Suspense fallback={<SectionSkeleton height="300px" />}>
        <FAQs />
      </Suspense>
    </div>
  );
}
