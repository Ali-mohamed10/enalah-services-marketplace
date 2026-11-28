import { Helmet } from "react-helmet-async";
import {
  defaultOgImage,
  normalizeCanonicalPath,
  buildAbsoluteUrl,
  resolvePublicImageUrl,
  defaultDescription,
  defaultTitle,
} from "../../data/seoConfig";
import { serializeJsonLd, sanitizeJsonLdList } from "../../utils/structuredData.js";

/**
 * Central SEO component for Enalah (react-helmet-async).
 * Handles title, description, robots, canonical, Open Graph, Twitter, and JSON-LD.
 */
const SEO = ({
  title = defaultTitle,
  description = defaultDescription,
  keywords,
  ogImage = defaultOgImage,
  ogImageAlt,
  ogType = "website",
  canonicalUrl,
  noIndex = false,
  structuredData,
  modifiedTime,
  publishedTime,
}) => {
  const cleanPath = normalizeCanonicalPath(canonicalUrl);
  const fullCanonicalUrl = cleanPath ? buildAbsoluteUrl(cleanPath) : null;
  const validOgImage = resolvePublicImageUrl(ogImage) || defaultOgImage;
  const imageAltText = ogImageAlt || title;
  const robotsContent = noIndex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  const jsonLdScripts = sanitizeJsonLdList(structuredData)
    .map((schema, idx) => {
      const json = serializeJsonLd(schema);
      if (!json) return null;
      return (
        <script key={`ld-json-${idx}`} type="application/ld+json">
          {json}
        </script>
      );
    })
    .filter(Boolean);

  return (
    <Helmet htmlAttributes={{ lang: "ar" }}>
      <title>{title}</title>
      <meta name="title" content={title} />
      <meta name="description" content={description} />
      {keywords ? <meta name="keywords" content={keywords} /> : null}
      <meta name="author" content="منصة إنالة الإدارية - Enalah Platform" />
      <meta name="robots" content={robotsContent} />
      <meta name="googlebot" content={robotsContent} />

      {/* Canonical + hreflang only for indexable public pages with a known path */}
      {fullCanonicalUrl && !noIndex ? (
        <>
          <link rel="canonical" href={fullCanonicalUrl} />
          <link rel="alternate" hrefLang="ar" href={fullCanonicalUrl} />
          <link rel="alternate" hrefLang="ar-SA" href={fullCanonicalUrl} />
          <link rel="alternate" hrefLang="x-default" href={fullCanonicalUrl} />
        </>
      ) : null}

      <meta property="og:type" content={ogType} />
      {fullCanonicalUrl ? <meta property="og:url" content={fullCanonicalUrl} /> : null}
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={validOgImage} />
      <meta property="og:image:alt" content={imageAltText} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content="ar_SA" />
      <meta property="og:site_name" content="Enalah - منصة إنالة الإدارية" />
      {modifiedTime ? (
        <meta property="article:modified_time" content={modifiedTime} />
      ) : null}
      {publishedTime ? (
        <meta property="article:published_time" content={publishedTime} />
      ) : null}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@Enalah_Com" />
      <meta name="twitter:creator" content="@Enalah_Com" />
      {fullCanonicalUrl ? <meta name="twitter:url" content={fullCanonicalUrl} /> : null}
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={validOgImage} />
      <meta name="twitter:image:alt" content={imageAltText} />

      {jsonLdScripts}
    </Helmet>
  );
};

export default SEO;
