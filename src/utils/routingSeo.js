import { categories } from "../data/serviceData.js";

/** Legacy public paths → canonical destinations (SPA + hosting). */
export const LEGACY_PUBLIC_REDIRECTS = {
  "/all-services": "/category/all-services",
  "/signup": "/auth/signup",
  "/signin": "/auth/signin",
  "/login": "/auth/signin",
  "/register": "/auth/signup",
  "/faq": "/faqs",
};

const STATIC_LOWERCASE_SEGMENTS = new Set([
  "category",
  "categories",
  "service",
  "community",
  "missing-services",
  "contact",
  "complaints-suggestions",
  "faqs",
  "privacy",
  "terms",
  "copyright",
  "refund-policy",
  "shipping-policy",
  "complaints-policy",
  "auth",
  "search",
]);

/**
 * Strip trailing slash (except `/`) and apply legacy aliases.
 * Does not alter `/user/:username` casing (usernames are case-sensitive in product rules).
 */
export function normalizePublicPathname(pathname = "/") {
  if (!pathname || typeof pathname !== "string") return "/";

  let path = pathname.split("?")[0].split("#")[0] || "/";
  if (path.length > 1 && path.endsWith("/")) {
    path = path.slice(0, -1);
  }

  const legacyKey = path.toLowerCase();
  if (LEGACY_PUBLIC_REDIRECTS[legacyKey]) {
    return LEGACY_PUBLIC_REDIRECTS[legacyKey];
  }

  const parts = path.split("/");
  if (parts.length >= 2 && parts[1]) {
    const seg = parts[1];
    if (STATIC_LOWERCASE_SEGMENTS.has(seg.toLowerCase()) && seg !== seg.toLowerCase()) {
      parts[1] = seg.toLowerCase();
    }
  }

  // Category ids are lowercase except legacy id "Other"
  if (parts[1] === "category" && parts[2] && parts[2] !== "Other") {
    const id = parts[2].toLowerCase();
    if (id !== parts[2]) parts[2] = id;
  }

  const next = parts.join("/") || "/";
  return next;
}

/**
 * Map a service document to its public category route.
 * Services store Arabic `mainCategory` titles matching `serviceData.categories`.
 */
export function resolveCategoryFromService(service) {
  if (!service) {
    return { id: null, path: "/categories", title: "التصنيفات" };
  }

  const title =
    (typeof service.mainCategory === "string" && service.mainCategory.trim()) ||
    (typeof service.category === "string" && service.category.trim()) ||
    "";

  if (service.categoryId) {
    const byId = categories.find((c) => c.id === service.categoryId);
    if (byId) {
      return {
        id: byId.id,
        path: `/category/${byId.id}`,
        title: byId.title,
      };
    }
  }

  const byTitle = categories.find(
    (c) => c.title === title || c.id === title,
  );
  if (byTitle && byTitle.id !== "all-services") {
    return {
      id: byTitle.id,
      path: `/category/${byTitle.id}`,
      title: byTitle.title,
    };
  }

  return {
    id: null,
    path: "/categories",
    title: title || "التصنيفات",
  };
}
