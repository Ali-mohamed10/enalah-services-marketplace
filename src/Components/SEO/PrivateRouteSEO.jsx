import SEO from "./SEO";

/**
 * Path prefixes that must never be indexed.
 * Layout applies this as a safety net when a page forgets its own SEO.
 */
export const PRIVATE_SEO_PREFIXES = [
  "/admin",
  "/chat",
  "/messages",
  "/wallet",
  "/favorites",
  "/orders",
  "/notifications",
  "/payment-success",
  "/payment-failed",
  "/deferred-payment",
  "/service/create",
  "/service/edit",
  "/auth/",
  "/verify-email",
  "/search",
];

export function isPrivateSeoPath(pathname = "") {
  const path = pathname.split("?")[0].split("#")[0] || "/";
  return PRIVATE_SEO_PREFIXES.some((prefix) => {
    if (prefix.endsWith("/")) {
      return path === prefix.slice(0, -1) || path.startsWith(prefix);
    }
    return path === prefix || path.startsWith(`${prefix}/`);
  });
}

/**
 * Fallback noindex for private / authenticated routes.
 */
const PrivateRouteSEO = ({ pathname }) => {
  if (!isPrivateSeoPath(pathname)) return null;

  return (
    <SEO
      title="إنالة | منطقة خاصة"
      description="صفحة خاصة داخل منصة إنالة وغير مخصصة للفهرسة."
      noIndex={true}
    />
  );
};

export default PrivateRouteSEO;
