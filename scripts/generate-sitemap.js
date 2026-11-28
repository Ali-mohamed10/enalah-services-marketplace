/**
 * Build-time sitemap generator for Enalah.
 * Prefers Supabase (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).
 * Falls back to Firebase Admin when Supabase env is missing (legacy).
 * Never blocks the Vite build on failure (exit 0).
 */
import fs from "fs";
import path from "path";
import process from "node:process";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { blogArticles } from "../src/data/blog/blogArticles.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env when present (Vite / local builds)
try {
  const dotenv = await import("dotenv");
  dotenv.config({ path: path.resolve(__dirname, "../.env") });
} catch {
  // optional
}

const baseUrl = "https://enalink.sa";
const today = new Date().toISOString().split("T")[0];

function escapeXml(unsafe) {
  if (typeof unsafe !== "string") return "";
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cleanDescription(desc) {
  if (!desc || typeof desc !== "string") return "";
  return escapeXml(
    desc
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .substring(0, 200),
  );
}

function formatDate(timestamp) {
  if (!timestamp) return today;
  try {
    if (typeof timestamp.toDate === "function") {
      return timestamp.toDate().toISOString().split("T")[0];
    }
    if (timestamp._seconds) {
      return new Date(timestamp._seconds * 1000).toISOString().split("T")[0];
    }
    const d = new Date(timestamp);
    if (!isNaN(d.getTime())) return d.toISOString().split("T")[0];
  } catch {
    // ignore
  }
  return today;
}

function isValidImageUrl(url) {
  return (
    typeof url === "string" &&
    (url.startsWith("http://") || url.startsWith("https://"))
  );
}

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
  { path: "category/all-services", changefreq: "weekly", priority: "0.8" },
  { path: "category/admin-services", changefreq: "weekly", priority: "0.8" },
  { path: "category/hr-services", changefreq: "weekly", priority: "0.8" },
  { path: "category/finance-accounting", changefreq: "weekly", priority: "0.8" },
  { path: "category/legal-governance", changefreq: "weekly", priority: "0.8" },
  { path: "category/marketing-media", changefreq: "weekly", priority: "0.8" },
  { path: "category/tech-info", changefreq: "weekly", priority: "0.8" },
  { path: "category/training-capacity", changefreq: "weekly", priority: "0.8" },
  { path: "category/logistics-support", changefreq: "weekly", priority: "0.8" },
  {
    path: "category/financial-sustainability",
    changefreq: "weekly",
    priority: "0.8",
  },
  { path: "category/e-services", changefreq: "weekly", priority: "0.8" },
  { path: "category/project-management", changefreq: "weekly", priority: "0.8" },
  { path: "privacy", changefreq: "monthly", priority: "0.5" },
  { path: "terms", changefreq: "monthly", priority: "0.5" },
  { path: "copyright", changefreq: "monthly", priority: "0.5" },
  { path: "refund-policy", changefreq: "monthly", priority: "0.5" },
  { path: "shipping-policy", changefreq: "monthly", priority: "0.5" },
  { path: "complaints-policy", changefreq: "monthly", priority: "0.5" },
];

function appendServiceUrl(xmlParts, data, id) {
  if (!isSitemapEligibleService(data)) return false;
  const serviceUrl = `${baseUrl}/service/${id}`;
  const lastmod = formatDate(data.updatedAt || data.createdAt || data.date);
  const title = escapeXml(data.title || "خدمة مهنية على منصة إنالة");
  const description = cleanDescription(data.description);

  const images = [];
  if (isValidImageUrl(data.coverImageUrl)) {
    images.push({ loc: data.coverImageUrl, title, caption: description });
  } else if (isValidImageUrl(data.coverImageBase64)) {
    images.push({ loc: data.coverImageBase64, title, caption: description });
  }
  const galleries = []
    .concat(Array.isArray(data.galleryImages) ? data.galleryImages : [])
    .concat(Array.isArray(data.images) ? data.images : []);
  for (const imgUrl of galleries) {
    if (isValidImageUrl(imgUrl) && !images.some((i) => i.loc === imgUrl)) {
      images.push({ loc: imgUrl, title, caption: description });
    }
  }

  let block = `  <url>
    <loc>${serviceUrl}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
`;
  for (const img of images) {
    block += `    <image:image>
      <image:loc>${escapeXml(img.loc)}</image:loc>
      <image:title>${img.title}</image:title>
      ${img.caption ? `<image:caption>${img.caption}</image:caption>` : ""}
    </image:image>
`;
  }
  block += `  </url>
`;
  xmlParts.push(block);
  return isOtherCategoryService(data);
}

function appendProfileUrl(xmlParts, data) {
  const username = data.username;
  if (!username || typeof username !== "string" || !/^[A-Za-z0-9_]+$/.test(username)) {
    return false;
  }
  if (data.userType === "buyer") return false;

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

  let block = `  <url>
    <loc>${profileUrl}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
`;
  if (avatarUrl) {
    block += `    <image:image>
      <image:loc>${escapeXml(avatarUrl)}</image:loc>
      <image:title>${name} - ${jobTitle}</image:title>
    </image:image>
`;
  }
  block += `  </url>
`;
  xmlParts.push(block);
  return true;
}

async function fetchFromSupabase() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const services = [];
  const pageSize = 1000;
  let from = 0;
  let page;
  do {
    const { data, error } = await supabase
      .from("services")
      .select(
        "id, title, status, description, category, main_category, cover_image_url, gallery_image_urls, username, updated_at, created_at",
      )
      .in("status", ["published", "active"])
      .order("updated_at", { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    page = data || [];
    for (const s of page) {
      services.push({
        id: s.id,
        title: s.title,
        status: s.status,
        description: s.description,
        category: s.category,
        mainCategory: s.main_category || s.category,
        coverImageUrl: s.cover_image_url,
        galleryImages: s.gallery_image_urls || [],
        username: s.username,
        updatedAt: s.updated_at,
        createdAt: s.created_at,
      });
    }
    from += pageSize;
  } while (page.length === pageSize);

  const sellerUsernames = [
    ...new Set(
      services
        .map((s) => s.username)
        .filter((u) => typeof u === "string" && /^[A-Za-z0-9_]+$/.test(u)),
    ),
  ];
  const profiles = [];
  for (let i = 0; i < sellerUsernames.length; i += 100) {
    const chunk = sellerUsernames.slice(i, i + 100);
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, username, full_name, user_type, job_title, profile_image_url, created_at, updated_at",
      )
      .in("username", chunk);
    if (error) throw error;
    for (const p of data || []) {
      profiles.push({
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

  console.log(
    `✅ Supabase: ${services.length} published services, ${profiles.length} seller profiles`,
  );
  return { services, profiles };
}

async function initFirebaseAdmin() {
  if (getApps().length > 0) return getFirestore();

  const possiblePaths = [
    path.resolve(__dirname, "../src/Firebase/serviceAccountKey.json"),
    path.resolve(
      __dirname,
      "../marketplace-payment-gateway-main/serviceAccountKey.json",
    ),
    path.resolve(__dirname, "../serviceAccountKey.json"),
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      try {
        const serviceAccount = JSON.parse(fs.readFileSync(p, "utf8"));
        const app = initializeApp({ credential: cert(serviceAccount) });
        console.log(
          `✅ Firebase Admin initialized with: ${path.basename(p)}`,
        );
        return getFirestore(app);
      } catch (err) {
        console.warn(`⚠️ Failed to parse ${p}:`, err.message);
      }
    }
  }

  try {
    const app = initializeApp({ projectId: "marketplace-be0c5" });
    console.log("✅ Firebase Admin initialized with default projectId");
    return getFirestore(app);
  } catch (err) {
    console.warn("⚠️ Could not initialize Firebase Admin:", err.message);
    return null;
  }
}

async function fetchFromFirebase() {
  const db = await initFirebaseAdmin();
  if (!db) return null;

  const services = [];
  const servicesSnap = await db.collection("services").get();
  servicesSnap.forEach((doc) => {
    services.push({ id: doc.id, ...(doc.data() || {}) });
  });

  const profiles = [];
  const usersSnap = await db.collection("users").get();
  usersSnap.forEach((doc) => {
    profiles.push({ id: doc.id, ...(doc.data() || {}) });
  });

  console.log(
    `✅ Firebase: ${services.length} services docs, ${profiles.length} user docs`,
  );
  return { services, profiles };
}

async function generateSitemap() {
  console.log("🚀 Generating static sitemap.xml…");

  const xmlParts = [];
  xmlParts.push(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd
        http://www.google.com/schemas/sitemap-image/1.1
        http://www.google.com/schemas/sitemap-image/1.1/sitemap-image.xsd">
`);

  for (const route of staticRoutes) {
    const loc = route.path ? `${baseUrl}/${route.path}` : `${baseUrl}/`;
    xmlParts.push(`  <url>
    <loc>${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>
`);
  }

  for (const article of blogArticles) {
    const loc = `${baseUrl}/blog/${article.slug}`;
    const lastmod = article.modifiedAt || article.publishedAt || today;
    xmlParts.push(`  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
`);
  }

  let source = null;
  try {
    source = await fetchFromSupabase();
  } catch (err) {
    console.warn("⚠️ Supabase sitemap fetch failed:", err.message);
  }
  if (!source) {
    try {
      source = await fetchFromFirebase();
    } catch (err) {
      console.warn("⚠️ Firebase sitemap fetch failed:", err.message);
    }
  }

  let servicesCount = 0;
  let hasOtherCategoryServices = false;
  let usersCount = 0;

  if (source) {
    for (const data of source.services) {
      const id = data.id;
      if (!id) continue;
      const other = appendServiceUrl(xmlParts, data, id);
      if (other) hasOtherCategoryServices = true;
      if (isSitemapEligibleService(data)) servicesCount++;
    }

    if (hasOtherCategoryServices) {
      xmlParts.push(`  <url>
    <loc>${baseUrl}/category/Other</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>
`);
    }

    const seen = new Set();
    for (const data of source.profiles) {
      if (!data.username || seen.has(data.username)) continue;
      // When using Supabase path, profiles are already filtered to sellers with services.
      // Firebase path still filters buyers inside appendProfileUrl.
      if (appendProfileUrl(xmlParts, data)) {
        seen.add(data.username);
        usersCount++;
      }
    }

    console.log(`📦 Added ${servicesCount} services, ${usersCount} profiles.`);
  } else {
    console.warn(
      "⚠️ No Supabase/Firebase credentials — writing static routes + blog only.",
    );
  }

  xmlParts.push(`</urlset>\n`);
  const xml = xmlParts.join("");

  const publicDir = path.resolve(__dirname, "../public");
  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), xml, "utf8");
  console.log(`✅ Sitemap written to public/sitemap.xml`);

  const distDir = path.resolve(__dirname, "../dist");
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, "sitemap.xml"), xml, "utf8");
    console.log(`✅ Sitemap mirrored to dist/sitemap.xml`);
  }
}

generateSitemap().catch((err) => {
  console.error("❌ Sitemap generation failed:", err);
  process.exit(0);
});
