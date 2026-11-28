import { useState, useCallback, memo } from "react";
import { useNavigate, Link } from "react-router-dom";
import Vector1 from "../../assets/imgs/Vector-1.svg";

/* ─── Lightweight Inline SVGs for Maximum LCP Performance ─── */
const SearchIcon = ({ className = "w-5 h-5" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
);

const ShieldCheckIcon = ({ className = "w-6 h-6" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const BoltIcon = ({ className = "w-6 h-6" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

const CreditCardIcon = ({ className = "w-6 h-6" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="14" x="2" y="5" rx="2" />
    <line x1="2" x2="22" y1="10" y2="10" />
  </svg>
);

const BuildingHandshakeIcon = ({ className = "w-6 h-6" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M3 21h18" />
    <path d="M5 21V7l8-4v18" />
    <path d="M19 21V11l-6-4" />
    <path d="M9 9v.01" />
    <path d="M9 13v.01" />
    <path d="M9 17v.01" />
  </svg>
);

const POPULAR_CATEGORIES = [
  { id: "admin-services", label: "الخدمات الإدارية" },
  { id: "finance-accounting", label: "المالية والمحاسبة" },
  { id: "e-services", label: "الخدمات الإلكترونية" },
  { id: "marketing-media", label: "التسويق والإعلام" },
  { id: "project-management", label: "إدارة المشاريع" },
  { id: "legal-governance", label: "الحوكمة والخدمات القانونية" },
];

const TRUST_BADGES = [
  {
    id: "guarantee",
    icon: <ShieldCheckIcon className="w-6 h-6 text-emerald-400" />,
    iconBg: "bg-emerald-500/20 border-emerald-500/30",
    title: "ضمان مالي 100%",
    subtitle: "حتى استلام العمل ورضاك",
  },
  {
    id: "speed",
    icon: <BoltIcon className="w-6 h-6 text-amber-400" />,
    iconBg: "bg-amber-500/20 border-amber-500/30",
    title: "إنجاز سريع واحترافي",
    subtitle: "نخبة من المستقلين المعتمدين",
  },
  {
    id: "payment",
    icon: <CreditCardIcon className="w-6 h-6 text-sky-400" />,
    iconBg: "bg-sky-500/20 border-sky-500/30",
    title: "دفع آمن ومرن",
    subtitle: "PayTabs وخيارات دفع آجل",
  },
  {
    id: "institutional",
    icon: <BuildingHandshakeIcon className="w-6 h-6 text-purple-400" />,
    iconBg: "bg-purple-500/20 border-purple-500/30",
    title: "موثوق ومعتمد",
    subtitle: "لتمكين الشركات والقطاع غير الربحي",
  },
];

/**
 * HeroSection — Premium high-conversion Hero implementation matching Figma node 1:41
 * Performance-optimized: Zero external animation JS libraries, purely CSS powered.
 */
const HeroSection = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchSubmit = useCallback(
    (e) => {
      if (e) e.preventDefault();
      const query = searchQuery.trim();
      if (query) {
        navigate(`/search?q=${encodeURIComponent(query)}`);
      }
    },
    [searchQuery, navigate],
  );

  return (
    <section
      dir="rtl"
      className="relative w-full min-h-[80vh] lg:min-h-[75vh] flex items-center justify-center bg-gradient-to-br from-[#0e3359] via-[#163f68] to-[#346888] overflow-hidden text-white pt-8 pb-12 px-4 sm:px-6 lg:px-8"
      aria-label="القسم الرئيسي لمنصة إنالة"
    >
      {/* ── Ambient Background Glow & Geometric Blurs (pure CSS radial gradients - zero GPU glitch) ── */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none z-0"
        aria-hidden="true"
      >
        <div className="absolute top-[-10%] right-[-5%] w-[450px] h-[450px] bg-[radial-gradient(circle,rgba(52,104,136,0.3),transparent_70%)]" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[450px] h-[450px] bg-[radial-gradient(circle,rgba(14,51,89,0.7),transparent_70%)]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] bg-[radial-gradient(circle,rgba(245,158,11,0.12),transparent_70%)]" />
        {/* Subtle dot overlay */}
        <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px]" />
      </div>

      <div className="container max-w-5xl mx-auto relative z-10 text-center">
        {/* Top & Search area constrained for perfect typography focus */}
        <div className="max-w-3xl mx-auto hero-animate flex flex-col items-center">
          {/* 1. Top Pill Badge */}
          <div className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 shadow-sm mb-6 transition-transform duration-200 hover:scale-105">
            <span className="text-xs sm:text-sm font-medium text-white tracking-wide">
              سوق الخدمات الإدارية والمهنية الأول في المملكة
            </span>
            <span className="text-sm" role="img" aria-label="السعودية">
              🇸🇦
            </span>
          </div>

          {/* 2. Main Headline (H1) */}
          <h1 className="text-2xl sm:text-4xl lg:text-[44px] font-bold leading-tight sm:leading-snug lg:leading-[1.25] mb-8 text-white tracking-tight">
            منصة الخدمات الإدارية والمهنية
            <span className="block mt-2 sm:mt-3 text-xl sm:text-3xl lg:text-[34px] font-bold text-white/95">
              أنجز أعمالك مع خبراء معتمدين{" "}
              <span className="relative inline-block text-[#f69e20] mx-1 sm:mx-2 whitespace-nowrap">
                <span>بضمان مالي كامل</span>
                <img
                  src={Vector1}
                  alt=""
                  className="absolute -bottom-6 sm:-bottom-9.5 left-0 w-full h-auto pointer-events-none select-none"
                  aria-hidden="true"
                />
              </span>
            </span>
          </h1>

          {/* 3. Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-white/90 mb-8 leading-relaxed max-w-2xl mx-auto font-normal">
            منصة إنالة تربط الشركات والمؤسسات والجمعيات غير الربحية بأفضل
            الكفاءات المتخصصة في المحاسبة، الموارد البشرية، الحوكمة، والحلول
            الإدارية.
          </p>

          {/* 4. Interactive Smart Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="w-full max-w-2xl bg-white rounded-full p-1.5 shadow-xl shadow-black/25 border border-white/30 flex items-center gap-2 mb-4 transition-all duration-200 focus-within:ring-3 focus-within:ring-white/25"
          >
            {/* Search Input */}
            <div className="flex-1 flex items-center pr-3 pl-2 min-w-0">
              <span className="text-slate-400 pl-2 shrink-0">
                <SearchIcon className="w-4 h-4 text-slate-400" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن خدمة، محاسب، مستشار قانوني، أو كاتب محتوى..."
                className="w-full bg-transparent text-slate-800 placeholder-slate-400 text-xs sm:text-sm font-medium focus:outline-hidden py-2"
                aria-label="البحث عن الخدمات والمهنيين"
              />
            </div>

            {/* Search Action Button */}
            <button
              type="submit"
              className="shrink-0 flex items-center gap-1.5 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-[#346888] hover:bg-[#285570] text-white font-bold text-xs sm:text-sm shadow-sm transition-all duration-200 cursor-pointer active:scale-95"
            >
              <span>بحث فوري</span>
              <SearchIcon className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* 5. Popular Quick Categories */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 mb-8 text-[11px] sm:text-xs">
            <span className="text-white/70 font-medium ml-1">شائع الآن:</span>
            {POPULAR_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.id}`}
                className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 font-medium transition-all duration-150 cursor-pointer hover:border-white/30 active:scale-95 inline-flex items-center"
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>

        {/* 6. Trust & Security Strip — Wide container so all text renders completely without truncation */}
        <div className="w-full max-w-5xl mx-auto pt-6 border-t border-white/15">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-right">
            {TRUST_BADGES.map((badge) => (
              <div
                key={badge.id}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.07] border border-white/10 hover:bg-white/[0.12] hover:border-white/20 transition-all duration-200 group"
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${badge.iconBg} transition-transform duration-200 group-hover:scale-105`}
                >
                  {badge.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-white leading-snug whitespace-nowrap">
                    {badge.title}
                  </p>
                  <p className="text-xs sm:text-[13px] text-white/80 mt-0.5 font-normal leading-relaxed">
                    {badge.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default memo(HeroSection);
