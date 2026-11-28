import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { normalizePublicPathname } from "../../utils/routingSeo";

/**
 * Client-side URL normalizer for SPA:
 * - strips trailing slashes
 * - redirects known legacy public aliases
 * - lowercases safe static path segments
 *
 * Uses history.replace (no extra history entry). Auth/payment query flows are preserved.
 */
const UrlNormalizer = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const current = location.pathname || "/";
    const normalized = normalizePublicPathname(current);
    if (normalized !== current) {
      navigate(
        {
          pathname: normalized,
          search: location.search,
          hash: location.hash,
        },
        { replace: true },
      );
    }
  }, [location.pathname, location.search, location.hash, navigate]);

  return null;
};

export default UrlNormalizer;
