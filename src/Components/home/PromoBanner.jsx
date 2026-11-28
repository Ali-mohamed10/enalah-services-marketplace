import { useState, useEffect, lazy, Suspense, memo } from "react";
import { useAuth } from "../../context/AuthContext";
import { isAdmin } from "../../utils/adminUtils";
import { subscribeToPromoBannerSettings } from "../../services/firebaseService";
import {
  HiGift,
  HiShieldCheck,
  HiClipboardCopy,
  HiCheck,
  HiX,
  HiCog,
} from "react-icons/hi";

// Lazy-load admin modal only when needed to keep critical bundle small
const AdminPromoBannerModal = lazy(() => import("../Admin/AdminPromoBannerModal"));

const BANNER_STORAGE_KEY = "enalah_dismissed_promo_banner_v1";
const SETTINGS_CACHE_KEY = "enalah_promo_settings_cache_v1";

const DEFAULT_SETTINGS = {
  enabled: true,
  discountCode: "WELCOME30",
  discountPercentage: 30,
  title: "عرض ترحيبي",
  text: "",
  dismissHours: 24,
};

const PromoBanner = memo(() => {
  const { user, userData } = useAuth();
  const isUserAdmin = Boolean(user && isAdmin(userData));
  const isSeller = Boolean(user && userData?.userType === "seller" && !isUserAdmin);

  // Initialize immediately from localStorage cache for instant 0ms above-fold render
  const [settings, setSettings] = useState(() => {
    try {
      const cached = localStorage.getItem(SETTINGS_CACHE_KEY);
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [isDismissed, setIsDismissed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Subscribe to real-time banner settings
  useEffect(() => {
    const unsubscribe = subscribeToPromoBannerSettings((data) => {
      if (data) {
        const next = {
          enabled: data.enabled !== false,
          discountCode: data.discountCode || "WELCOME30",
          discountPercentage: data.discountPercentage || 30,
          title: data.title || "عرض ترحيبي",
          text: data.text || "",
          dismissHours: data.dismissHours !== undefined ? Number(data.dismissHours) : 24,
        };
        setSettings(next);
        try {
          localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
    });

    return () => unsubscribe && unsubscribe();
  }, []);

  // Check configurable dismissal duration
  useEffect(() => {
    const dismissedAt = localStorage.getItem(BANNER_STORAGE_KEY);
    if (dismissedAt) {
      const hoursSinceDismissed =
        (Date.now() - parseInt(dismissedAt, 10)) / (1000 * 60 * 60);
      const targetHours = Number(settings.dismissHours) || 24;
      if (targetHours > 0 && hoursSinceDismissed < targetHours) {
        setIsDismissed(true);
      } else {
        setIsDismissed(false);
      }
    }
  }, [settings.dismissHours]);

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(settings.discountCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDismiss = (e) => {
    e.stopPropagation();
    setIsDismissed(true);
    localStorage.setItem(BANNER_STORAGE_KEY, Date.now().toString());
  };

  // Hide completely from sellers (buyers and visitors only)
  if (isSeller) {
    return null;
  }

  // If banner is disabled:
  // - Visitors see nothing
  // - Admins see a small notice bar at bottom to easily manage/enable it
  if (!settings.enabled) {
    if (!isUserAdmin) return null;

    return (
      <>
        <aside
          aria-label="لوحة تحكم البانر"
          className="fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 text-slate-300 py-2 px-4 text-xs font-medium border-t border-slate-700 shadow-2xl backdrop-blur-md"
          dir="rtl"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[11px] font-bold">
                لوحة الإدارة
              </span>
              <span>⚠️ البانر الترويجي معطل حالياً ومخفي عن الزوار.</span>
            </div>

            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="inline-flex items-center gap-1 px-3 py-1 bg-main hover:bg-main-muted text-white rounded-md text-xs font-bold transition-colors shadow-2xs"
            >
              <HiCog className="w-3.5 h-3.5" />
              تفعيل وإعدادات البانر
            </button>
          </div>
        </aside>

        <AdminPromoBannerModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
        />
      </>
    );
  }

  // If dismissed:
  // - Visitors see nothing
  // - Admins get a floating gear icon in the bottom corner to quickly access banner settings
  if (isDismissed) {
    if (!isUserAdmin) return null;

    return (
      <>
        <button
          type="button"
          onClick={() => setShowEditModal(true)}
          title="إعدادات البانر الترويجي (للإدارة فقط)"
          className="fixed bottom-4 left-4 z-40 p-2.5 bg-slate-900/90 hover:bg-main text-white rounded-full shadow-xl border border-slate-700 hover:border-main transition-all duration-200 cursor-pointer flex items-center gap-1.5 text-xs font-bold"
        >
          <HiGift className="w-4 h-4 text-amber-400" />
          <span className="hidden sm:inline">إعدادات البانر</span>
        </button>

        <AdminPromoBannerModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          onSuccess={() => setIsDismissed(false)}
        />
      </>
    );
  }

  return (
    <>
      <aside
        aria-label="العروض الترويجية"
        className="w-full bg-linear-to-r from-main/90 via-main to-primary text-white py-1.5 sm:py-2.5 px-3 sm:px-4 shadow-sm border-b border-white/10 relative z-30 transition-all duration-300"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Left Side: Guarantees & Code */}
          <div className="flex items-center gap-2 sm:gap-3 overflow-hidden text-xs sm:text-sm font-medium">
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/30 text-[11px] font-bold shrink-0">
              <HiGift className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 animate-bounce" />
              <span className="inline">
                {settings.title || "عرض ترحيبي"}
              </span>
              <span className="sm:hidden">
                خصم {settings.discountPercentage}%
              </span>
            </span>

            <span className="inline text-white/95 truncate">
              {settings.text || (
                <>
                  احصل على خصم{" "}
                  <strong className="text-amber-300 font-extrabold">
                    {settings.discountPercentage}%
                  </strong>{" "}
                  على أول طلب خدمة لك!
                </>
              )}
            </span>

            {/* Copyable Code Badge */}
            <button
              type="button"
              onClick={handleCopy}
              title="انقر لنسخ الكود"
              className="inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 bg-white/15 hover:bg-white/25 border border-white/30 rounded-lg font-mono font-bold text-[11px] sm:text-xs tracking-wider transition-all cursor-pointer shadow-2xs shrink-0"
            >
              <span className="text-amber-200 uppercase font-bold">
                {settings.discountCode}
              </span>
              {copied ? (
                <span className="inline-flex items-center gap-0.5 text-emerald-300 text-[10px] sm:text-[11px] font-sans font-bold">
                  <HiCheck className="w-3 h-3" />
                  <span>تم النسخ!</span>
                </span>
              ) : (
                <HiClipboardCopy className="w-3 h-3 text-white/80" />
              )}
            </button>
          </div>

          {/* Right Side: Trust & Dismiss */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="hidden md:inline-flex items-center gap-1 text-emerald-200 text-xs font-bold bg-emerald-950/30 px-2.5 py-1 rounded-md border border-emerald-400/20">
              <HiShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>ضمان استرداد كامل 100%</span>
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="إغلاق التنبيه"
              className="p-1 text-white/70 hover:text-white hover:bg-main/80 bg-main/50 rounded-md transition-colors"
            >
              <HiX className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Render Admin Edit Modal (Lazily loaded only when opened by an admin) */}
      {isUserAdmin && showEditModal && (
        <Suspense fallback={null}>
          <AdminPromoBannerModal
            isOpen={showEditModal}
            onClose={() => setShowEditModal(false)}
            onSuccess={() => setIsDismissed(false)}
          />
        </Suspense>
      )}
    </>
  );
});

PromoBanner.displayName = "PromoBanner";
export default PromoBanner;
