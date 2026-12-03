import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import useSearchServices from "../../hooks/useSearchServices";
import { calculateOrderPricing } from "../../services/platformSettingsService";

const SearchRoundedIcon = ({ fontSize = 20, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={fontSize} height={fontSize} className={className}>
    <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
  </svg>
);

const CloseRoundedIcon = ({ fontSize = 20, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={fontSize} height={fontSize} className={className}>
    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" />
  </svg>
);

const SARIconSmall = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1124.14 1256.39" className={className} width={12} height={12}>
    <path
      d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"
      fill="currentColor"
    />
    <path
      d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"
      fill="currentColor"
    />
  </svg>
);

export default function SearchOverlay({ onClose, isOpen }) {
  const [query, setQuery] = useState("");
  const { results, loading } = useSearchServices(query);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  // Focus input when overlay opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      // Small timeout to allow transition to mount
      const timer = setTimeout(() => {
        inputRef.current.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
      onClose();
    }
  };

  const handleSuggestionClick = (serviceId) => {
    navigate(`/service/${serviceId}`);
    onClose();
  };

  // Close when clicking background backdrop
  const handleBackdropClick = (e) => {
    if (containerRef.current && !containerRef.current.contains(e.target)) {
      onClose();
    }
  };

  // Select suggestions limit
  const displaySuggestions = results.slice(0, 5);

  return (
    <div
      onClick={handleBackdropClick}
      className={`fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300 flex items-start justify-center ${
        isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
      style={{ top: 0, bottom: 0, left: 0, right: 0 }}
      dir="rtl"
    >
      <div
        ref={containerRef}
        className={`w-full bg-white shadow-xl border-b border-slate-100 transition-all duration-300 ease-out transform ${
          isOpen ? "translate-y-0" : "-translate-y-10"
        }`}
      >
        <div className="max-w-6xl mx-auto px-3 py-3 md:px-4 md:py-6 flex flex-col gap-3 md:gap-4">
          {/* Input Bar */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 md:gap-3 relative">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن الخدمة التي تريدها..."
                className="w-full pl-9 pr-10 md:pl-10 md:pr-12 py-2 md:py-3 bg-slate-50 border border-slate-200 focus:border-main focus:bg-white rounded-full text-slate-800 placeholder-slate-400 font-medium text-sm md:text-base outline-hidden transition-all duration-200 shadow-inner"
                aria-label="بحث عن خدمات"
              />
              <SearchRoundedIcon className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 text-slate-400" fontSize={18} />
              
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer rounded-full p-1 hover:bg-slate-100 transition"
                  aria-label="مسح حقل البحث"
                >
                  <CloseRoundedIcon fontSize={14} />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!query.trim()}
              className={`px-4 md:px-6 py-2 md:py-3 rounded-full font-bold text-white transition-all shadow-md active:scale-95 shrink-0 text-sm md:text-base ${
                query.trim()
                  ? "bg-main hover:bg-main-muted cursor-pointer"
                  : "bg-slate-300 cursor-not-allowed"
              }`}
            >
              بحث
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 md:p-3 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-full cursor-pointer transition shrink-0"
              aria-label="إغلاق البحث"
            >
              <CloseRoundedIcon fontSize={18} />
            </button>
          </form>

          {/* Suggestions Dropdown */}
          {query.trim() && (
            <div className="border-t border-slate-100 pt-3 animate-fade-in">
              <div className="flex items-center justify-between px-2 mb-2 text-xs font-semibold text-slate-400">
                <span>اقتراحات البحث</span>
                {loading && <span className="animate-pulse text-main">جاري البحث...</span>}
              </div>

              {loading && displaySuggestions.length === 0 ? (
                <div className="space-y-2 py-3 px-2">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="flex items-center justify-between animate-pulse">
                      <div className="flex items-center gap-3 w-2/3">
                        <div className="w-4 h-4 bg-slate-200 rounded-full shrink-0"></div>
                        <div className="h-4 bg-slate-200 rounded-sm w-full"></div>
                      </div>
                      <div className="h-4 bg-slate-200 rounded-sm w-12"></div>
                    </div>
                  ))}
                </div>
              ) : displaySuggestions.length > 0 ? (
                <div className="divide-y divide-slate-50 overflow-hidden rounded-xl border border-slate-50 bg-white">
                  {displaySuggestions.map((service) => (
                    <div
                      key={service.id}
                      onClick={() => handleSuggestionClick(service.id)}
                      className="group flex items-center justify-between p-3.5 hover:bg-slate-50/80 cursor-pointer transition-all duration-150"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <SearchRoundedIcon className="text-slate-300 group-hover:text-main shrink-0 transition-colors" fontSize={18} />
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-800 text-sm group-hover:text-main line-clamp-1 transition-colors">
                            {service.title}
                          </span>
                          <span className="text-[11px] text-slate-400 block mt-0.5">
                            {service.mainCategory || service.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 pl-1">
                        {(() => {
                          const p = calculateOrderPricing(service.price, 0);
                          if (p.isText) {
                            return (
                              <span className="text-xs font-bold text-green-600">
                                {p.originalPrice === "تطوع" ? "مجانية" : "اتصال"}
                              </span>
                            );
                          }
                          return (
                            <>
                              <span className="text-xs font-bold text-green-600">
                                {Number(p.buyerBasePrice.toFixed(2))}
                              </span>
                              <SARIconSmall className="text-green-600 fill-current" />
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  ))}

                  {/* View All Results bar */}
                  <div
                    onClick={handleSearchSubmit}
                    className="flex items-center justify-center p-3 bg-slate-50 hover:bg-slate-100 text-main text-sm font-bold cursor-pointer transition-all duration-150 text-center gap-2"
                  >
                    <span>عرض جميع النتائج لـ "{query}"</span>
                    <span className="text-xs text-slate-400 font-medium">({results.length} خدمة متوفرة)</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 px-4">
                  <p className="text-slate-600 font-medium text-sm mb-2">
                    🔍 لم نجد أي خدمات تطابق "{query}"
                  </p>
                  <p className="text-slate-400 text-xs mb-4 max-w-xs mx-auto">
                    لم تجد طلبك؟ اطرح احتياجك ليصلك عروض مخصصة من الخبراء
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/missing-services${query ? `?q=${encodeURIComponent(query)}` : ""}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-main hover:bg-main-muted text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer active:scale-95"
                  >
                    <span>✨ طلب خدمة غير متوفرة</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
