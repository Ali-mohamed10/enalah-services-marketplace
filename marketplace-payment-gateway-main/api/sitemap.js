const USE_SUPABASE = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

let db;
if (!USE_SUPABASE) {
  try {
    const fs = require("../firestore");
    db = fs.db;
  } catch (e) {
    // Firestore not initialized
  }
}

/**
 * Helper to escape special XML characters
 */
function escapeXml(unsafe) {
  if (typeof unsafe !== "string") return "";
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Clean & normalize description for XML tags
 */
function cleanDescription(desc) {
  if (!desc || typeof desc !== "string") return "";
  return escapeXml(
    desc
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .substring(0, 200)
  );
}

/**
 * Format timestamp / date to YYYY-MM-DD
 */
function formatDate(timestamp) {
  if (!timestamp) return new Date().toISOString().split("T")[0];

  try {
    // Firestore Timestamp
    if (typeof timestamp.toDate === "function") {
      return timestamp.toDate().toISOString().split("T")[0];
    }
    // _seconds property from serialized Timestamp
    if (timestamp._seconds) {
      return new Date(timestamp._seconds * 1000).toISOString().split("T")[0];
    }
    // String or JS Date
    const d = new Date(timestamp);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split("T")[0];
    }
  } catch {
    // Fallback
  }
  return new Date().toISOString().split("T")[0];
}

/**
 * Check if URL is a valid public HTTP(S) image URL
 */
function isValidImageUrl(url) {
  return typeof url === "string" && (url.startsWith("http://") || url.startsWith("https://"));
}

/**
 * Public listing eligibility for sitemaps — keep in sync with scripts/generate-sitemap.js
 * and app filters (missing status = legacy published).
 */
function isSitemapEligibleService(data) {
  if (!data || typeof data.title !== "string" || !data.title.trim()) return false;
  const status = data.status;
  if (!status || status === "published" || status === "active") return true;
  return false;
}

function isOtherCategoryService(data) {
  return (
    data?.categoryId === "Other" ||
    data?.mainCategory === "خدمات أخرى" ||
    data?.category === "خدمات أخرى"
  );
}

const staticRoutes = [
  { path: "", changefreq: "daily", priority: "1.0" },
  { path: "about", changefreq: "monthly", priority: "0.8" },
  { path: "categories", changefreq: "weekly", priority: "0.9" },
  { path: "community", changefreq: "daily", priority: "0.8" },
  { path: "blog", changefreq: "daily", priority: "0.8" },
  { path: "faqs", changefreq: "weekly", priority: "0.8" },
  { path: "missing-services", changefreq: "weekly", priority: "0.7" },
  { path: "contact", changefreq: "monthly", priority: "0.7" },
  { path: "complaints-suggestions", changefreq: "monthly", priority: "0.6" },
  // Category specific pages (Other added dynamically only when it has public services)
  { path: "category/all-services", changefreq: "weekly", priority: "0.8" },
  { path: "category/admin-services", changefreq: "weekly", priority: "0.8" },
  { path: "category/hr-services", changefreq: "weekly", priority: "0.8" },
  { path: "category/finance-accounting", changefreq: "weekly", priority: "0.8" },
  { path: "category/legal-governance", changefreq: "weekly", priority: "0.8" },
  { path: "category/marketing-media", changefreq: "weekly", priority: "0.8" },
  { path: "category/tech-info", changefreq: "weekly", priority: "0.8" },
  { path: "category/training-capacity", changefreq: "weekly", priority: "0.8" },
  { path: "category/logistics-support", changefreq: "weekly", priority: "0.8" },
  { path: "category/financial-sustainability", changefreq: "weekly", priority: "0.8" },
  { path: "category/e-services", changefreq: "weekly", priority: "0.8" },
  { path: "category/project-management", changefreq: "weekly", priority: "0.8" },
  // Legal pages
  { path: "privacy", changefreq: "monthly", priority: "0.5" },
  { path: "terms", changefreq: "monthly", priority: "0.5" },
  { path: "copyright", changefreq: "monthly", priority: "0.5" },
  { path: "refund-policy", changefreq: "monthly", priority: "0.5" },
  { path: "shipping-policy", changefreq: "monthly", priority: "0.5" },
  { path: "complaints-policy", changefreq: "monthly", priority: "0.5" },
];

const BLOG_ARTICLES = [
  "buy-administrative-services-guarantee-guide",
  "seller-guide-publish-successful-service",
  "administrative-outsourcing-vs-hiring-guide",
  "feasibility-study-guide-saudi-startups",
  "essential-government-e-services-saudi-enterprises",
  "build-startup-organizational-structure-guide",
  "essential-commercial-contracts-saudi-companies",
  "qiwa-platform-guide-saudi-enterprises",
  "tender-specifications-rfp-preparation-guide",
  "write-compelling-service-title-description",
  "npo-establishment-services-saudi-guide",
  "hire-remote-accountant-saudi-companies-guide",
  "saudi-vat-zakat-filing-compliance-guide",
  "government-outsourcing-esnad-guide",
  "npo-fundraising-grant-proposal-writing-guide",
  "npo-governance-compliance-standards-guide",
  "saudi-freelance-license-wathiqa-guide",
];

/**
 * Serverless Sitemap Generator Handler
 */
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const baseUrl = "https://enalink.sa";
    const today = new Date().toISOString().split("T")[0];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd
        http://www.google.com/schemas/sitemap-image/1.1
        http://www.google.com/schemas/sitemap-image/1.1/sitemap-image.xsd">
`;

    // 1. Add Static Routes
    for (const route of staticRoutes) {
      const loc = route.path ? `${baseUrl}/${route.path}` : `${baseUrl}/`;
      xml += `  <url>
    <loc>${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>
`;
    }

    // 1.1 Add Blog Articles
    for (const slug of BLOG_ARTICLES) {
      xml += `  <url>
    <loc>${baseUrl}/blog/${slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
`;
    }

    // 2. Fetch and Add Published Services
    let hasOtherCategoryServices = false;
    let rawServices = [];
    try {
      if (USE_SUPABASE) {
        const { getSupabaseAdmin } = require("../supabase");
        const supabase = getSupabaseAdmin();
        // Paginate — PostgREST default max rows is typically 1000
        const pageSize = 1000;
        let from = 0;
        let page;
        do {
          const { data, error: sErr } = await supabase
            .from("services")
            .select(
              "id, title, status, description, category, main_category, cover_image_url, gallery_image_urls, username, updated_at, created_at",
            )
            .in("status", ["published", "active"])
            .order("updated_at", { ascending: false })
            .range(from, from + pageSize - 1);
          if (sErr) throw sErr;
          page = data || [];
          for (const s of page) {
            rawServices.push({
              id: s.id,
              title: s.title,
              status: s.status,
              description: s.description,
              category: s.category,
              mainCategory: s.main_category || s.category,
              categoryId: null,
              coverImageUrl: s.cover_image_url,
              coverImageBase64: s.cover_image_url,
              galleryImages: s.gallery_image_urls || [],
              username: s.username,
              updatedAt: s.updated_at,
              createdAt: s.created_at,
            });
          }
          from += pageSize;
        } while (page.length === pageSize);
      } else if (db) {
        const servicesSnap = await db.collection("services").get();
        servicesSnap.forEach((doc) => {
          rawServices.push({ id: doc.id, ...(doc.data() || {}) });
        });
      }

      rawServices.forEach((data) => {
        if (!isSitemapEligibleService(data)) {
          return;
        }
        if (isOtherCategoryService(data)) {
          hasOtherCategoryServices = true;
        }

        const serviceUrl = `${baseUrl}/service/${data.id}`;
        const lastmod = formatDate(data.updatedAt || data.createdAt || data.date);
        const title = escapeXml(data.title || "خدمة مهنية على منصة إنالة");
        const description = cleanDescription(data.description);

        // Collect valid images
        const images = [];
        if (isValidImageUrl(data.coverImageUrl)) {
          images.push({ loc: data.coverImageUrl, title, caption: description });
        } else if (isValidImageUrl(data.coverImageBase64)) {
          // If stored as URL inside fallback field
          images.push({ loc: data.coverImageBase64, title, caption: description });
        }

        // Additional gallery images
        if (Array.isArray(data.galleryImages)) {
          data.galleryImages.forEach((imgUrl) => {
            if (isValidImageUrl(imgUrl) && !images.some((i) => i.loc === imgUrl)) {
              images.push({ loc: imgUrl, title, caption: description });
            }
          });
        }
        if (Array.isArray(data.images)) {
          data.images.forEach((imgUrl) => {
            if (isValidImageUrl(imgUrl) && !images.some((i) => i.loc === imgUrl)) {
              images.push({ loc: imgUrl, title, caption: description });
            }
          });
        }

        xml += `  <url>
    <loc>${serviceUrl}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
`;
        // Append Google Image extension tags
        for (const img of images) {
          xml += `    <image:image>
      <image:loc>${escapeXml(img.loc)}</image:loc>
      <image:title>${img.title}</image:title>
      ${img.caption ? `<image:caption>${img.caption}</image:caption>` : ""}
    </image:image>
`;
        }

        xml += `  </url>
`;
      });

      if (hasOtherCategoryServices) {
        xml += `  <url>
    <loc>${baseUrl}/category/Other</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>
`;
      }
    } catch (servicesErr) {
      console.error("[Sitemap Generator] Error querying services:", servicesErr);
    }

    // 3. Public seller profiles — prefer usernames that have ≥1 published service
    try {
      let rawUsers = [];
      if (USE_SUPABASE) {
        const { getSupabaseAdmin } = require("../supabase");
        const supabase = getSupabaseAdmin();
        const sellerUsernames = new Set(
          rawServices
            .map((s) => s.username)
            .filter((u) => typeof u === "string" && /^[A-Za-z0-9_]+$/.test(u)),
        );
        if (sellerUsernames.size > 0) {
          const usernameList = [...sellerUsernames];
          const chunkSize = 100;
          for (let i = 0; i < usernameList.length; i += chunkSize) {
            const chunk = usernameList.slice(i, i + chunkSize);
            const { data: profiles, error: pErr } = await supabase
              .from("profiles")
              .select(
                "id, username, full_name, user_type, job_title, profile_image_url, created_at, updated_at",
              )
              .in("username", chunk);
            if (pErr) throw pErr;
            for (const p of profiles || []) {
              rawUsers.push({
                id: p.id,
                username: p.username,
                fullName: p.full_name,
                userType: p.user_type,
                jobTitle: p.job_title,
                profileImage: p.profile_image_url,
                createdAt: p.created_at,
                updatedAt: p.updated_at,
              });
            }
          }
        }
      } else if (db) {
        const usersSnap = await db.collection("users").get();
        usersSnap.forEach((doc) => {
          rawUsers.push({ id: doc.id, ...(doc.data() || {}) });
        });
      }

      const seenUsernames = new Set();
      rawUsers.forEach((data) => {
        const username = data.username;
        if (!username || typeof username !== "string" || !/^[A-Za-z0-9_]+$/.test(username)) {
          return;
        }
        if (seenUsernames.has(username)) return;
        seenUsernames.add(username);

        // Exclude buyer-only accounts; include sellers and legacy profiles
        if (data.userType === "buyer") {
          return;
        }

        const profileUrl = `${baseUrl}/user/${username}`;
        const lastmod = formatDate(data.updatedAt || data.createdAt);
        const name = escapeXml(data.fullName || data.name || username);
        const jobTitle = escapeXml(data.jobTitle || "مستقل على منصة إنالة");

        const avatarUrl = isValidImageUrl(data.profileImage)
          ? data.profileImage
          : isValidImageUrl(data.profileImageBase64)
          ? data.profileImageBase64
          : isValidImageUrl(data.avatarUrl)
          ? data.avatarUrl
          : null;

        xml += `  <url>
    <loc>${profileUrl}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
`;
        if (avatarUrl) {
          xml += `    <image:image>
      <image:loc>${escapeXml(avatarUrl)}</image:loc>
      <image:title>${name} - ${jobTitle}</image:title>
    </image:image>
`;
        }

        xml += `  </url>
`;
      });
    } catch (usersErr) {
      console.error("[Sitemap Generator] Error querying users:", usersErr);
    }

    xml += `</urlset>`;

    // Set XML and caching headers (12h CDN cache, 24h stale-while-revalidate)
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=43200, stale-while-revalidate=86400");
    return res.status(200).send(xml);
  } catch (error) {
    console.error("[Sitemap Handler Error]:", error);
    return res.status(500).send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://enalink.sa/</loc>
    <lastmod>${new Date().toISOString().split("T")[0]}</lastmod>
  </url>
</urlset>`);
  }
};
