import { useMemo } from "react";
import SEO from "../Components/SEO/SEO";
import Breadcrumbs from "../Components/SEO/Breadcrumbs";
import {
  pagesSeoConfig,
  generateAboutPageSchema,
  generateBreadcrumbSchema,
} from "../data/seoConfig";
import AboutHero from "../Components/About/AboutHero";
import AboutEntityBadges from "../Components/About/AboutEntityBadges";
import AboutMissionVision from "../Components/About/AboutMissionVision";
import AboutEscrowGuarantee from "../Components/About/AboutEscrowGuarantee";
import AboutAudience from "../Components/About/AboutAudience";
import AboutCTA from "../Components/About/AboutCTA";

/**
 * AboutPage — Official About Page for Enalah Administrative Platform
 * Fully optimized for AEO & Entity Knowledge Graph verification with zero heavy dependencies.
 */
const AboutPage = () => {
  const breadcrumbsList = useMemo(
    () => [
      { name: "الرئيسية", url: "/" },
      { name: "عن إنالة", url: "/about" },
    ],
    []
  );

  const breadcrumbSchema = useMemo(
    () => generateBreadcrumbSchema(breadcrumbsList),
    [breadcrumbsList]
  );

  const aboutSchema = useMemo(() => generateAboutPageSchema(), []);

  const structuredDataList = useMemo(
    () => [breadcrumbSchema, aboutSchema].filter(Boolean),
    [breadcrumbSchema, aboutSchema]
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans" dir="rtl">
      {/* SEO & Helmet Meta Tags */}
      <SEO
        title={pagesSeoConfig.about.title}
        description={pagesSeoConfig.about.description}
        keywords={pagesSeoConfig.about.keywords}
        canonicalUrl="/about"
        ogType="website"
        structuredData={structuredDataList}
      />

      {/* Breadcrumbs Navigation Bar */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="container max-w-5xl mx-auto px-4 sm:px-6 py-3">
          <Breadcrumbs items={breadcrumbsList} />
        </div>
      </div>

      {/* Main Semantic Content */}
      <main role="main" className="flex-1">
        {/* 1. Hero with Answer-First definition & H1 */}
        <AboutHero />

        {/* 2. Official Saudi Verification Badges & CR / ZATCA details */}
        <AboutEntityBadges />

        {/* 3. Vision, Mission & Values */}
        <AboutMissionVision />

        {/* 4. Escrow Financial Guarantee system & dispute resolution */}
        <AboutEscrowGuarantee />

        {/* 5. Target Audience segmentation */}
        <AboutAudience />

        {/* 6. Actionable Next-step CTA banner */}
        <AboutCTA />
      </main>
    </div>
  );
};

export default AboutPage;
