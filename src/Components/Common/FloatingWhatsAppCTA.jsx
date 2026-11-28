import { memo, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { trackWhatsAppClick } from "../../utils/analytics";

/**
 * Lightweight SVG WhatsApp Icon
 */
const WhatsAppIcon = ({ className = "w-7 h-7 text-white" }) => (
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M16.02 2C8.28 2 2 8.28 2 16.02c0 2.58.7 5.09 2.03 7.28L2.08 30l6.9-1.92a14.03 14.03 0 0 0 7.04 1.88h.01c7.74 0 14.02-6.28 14.02-14.02 0-3.75-1.46-7.27-4.11-9.92C23.29 3.46 19.77 2 16.02 2zm8.17 19.88c-.34.96-1.7 1.84-2.77 2.07-.73.16-1.68.29-4.89-1.04-4.1-1.7-6.75-5.88-6.96-6.16-.2-.27-1.66-2.21-1.66-4.22 0-2.01 1.05-3 1.43-3.41.38-.41.83-.52 1.11-.52.28 0 .56 0 .8.01.26.02.6.09.92.74.34.68 1.16 2.83 1.26 3.04.1.21.17.46.03.74-.14.28-.21.46-.42.7-.21.25-.44.55-.63.74-.21.21-.43.44-.19.86.25.42 1.1 1.81 2.36 2.93 1.62 1.44 2.99 1.89 3.42 2.1.42.21.67.18.92-.11.25-.28 1.07-1.25 1.36-1.68.28-.43.57-.36.96-.21.39.14 2.47 1.17 2.89 1.38.42.21.7.31.8.48.1.18.1 1.02-.24 1.98z" />
  </svg>
);

const SUPPORT_PHONE = "966563005123";
const DEFAULT_MESSAGE = "مرحباً، أحتاج مساعدة في إنالة";

/**
 * Floating WhatsApp CTA Button
 *
 * Provides a fixed, high-conversion support gateway at the bottom-left corner of the page.
 * Performance engineered:
 * - Pure CSS animations & transitions (no heavy animation libs / zero Framer Motion)
 * - Fires GA4 'whatsapp_click' conversion event
 * - Accessible with proper aria-labels and external link attributes
 */
const FloatingWhatsAppCTA = () => {
  const location = useLocation();

  const handleClick = useCallback(() => {
    trackWhatsAppClick({
      page: location.pathname,
      source: "floating_cta_button",
    });
  }, [location.pathname]);

  const whatsappHref = `https://wa.me/${SUPPORT_PHONE}?text=${encodeURIComponent(
    DEFAULT_MESSAGE
  )}`;

  return (
    <aside
      aria-label="زر الدعم عبر واتساب"
      className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-50 flex items-center group select-none pointer-events-auto"
      dir="rtl"
    >
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        aria-label="تواصل مع فريق دعم منصة إنالة عبر واتساب"
        className="relative flex items-center justify-center w-14 h-14 sm:w-15 sm:h-15 rounded-full bg-[#25D366] text-white shadow-[0_4px_20px_rgba(37,211,102,0.45)] hover:shadow-[0_6px_28px_rgba(37,211,102,0.65)] hover:bg-[#20ba5a] active:scale-95 transition-all duration-300 transform-gpu focus:outline-none focus:ring-4 focus:ring-emerald-400/40"
      >
        {/* Subtle breathing ripple halo (pure CSS) */}
        <span
          className="absolute -inset-1 rounded-full bg-[#25D366]/30 animate-ping opacity-60 pointer-events-none"
          aria-hidden="true"
        />

        {/* WhatsApp Icon */}
        <WhatsAppIcon className="w-8 h-8 sm:w-8.5 sm:h-8.5 text-white transition-transform duration-300 group-hover:scale-110" />

        {/* Status indicator dot */}
        <span
          className="absolute top-1 right-1 w-3.5 h-3.5 bg-emerald-300 border-2 border-white rounded-full shadow-xs"
          title="متصل الآن"
          aria-hidden="true"
        />

        {/* Floating Tooltip Label (Shows on hover/focus, positioned right of button in RTL) */}
        <span
          role="tooltip"
          className="pointer-events-none absolute right-full mr-3 px-3 py-1.5 bg-slate-900/95 text-white text-xs font-semibold rounded-lg shadow-xl border border-slate-700/80 whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity duration-200 translate-x-1 group-hover:translate-x-0"
        >
          مساعد إنالة | تواصل معنا عبر واتساب
        </span>
      </a>
    </aside>
  );
};

export default memo(FloatingWhatsAppCTA);
