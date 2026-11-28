import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Tracks Single Page Application (SPA) route transitions in Google Analytics 4 (GA4).
 * Fires a `page_view` event whenever the route pathname or search parameters change.
 */
const GoogleAnalyticsTracker = () => {
  const location = useLocation();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const path = location.pathname + location.search;

    // Small delay to allow react-helmet-async to update document.title
    const timer = setTimeout(() => {
      if (typeof window.gtag === "function") {
        window.gtag("event", "page_view", {
          page_path: path,
          page_location: window.location.href,
          page_title: document.title || "منصة إنالة الإدارية",
        });
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [location.pathname, location.search]);

  return null;
};

export default GoogleAnalyticsTracker;
