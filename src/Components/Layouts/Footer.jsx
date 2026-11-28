import { memo } from "react";
import { Link } from "react-router-dom";
import Logo from "../../assets/imgs/Logo.webp";
import visaMastercard from "../../assets/imgs/visa-mastercard.webp";
import mada from "../../assets/imgs/mada.webp";
import { HiOutlineBuildingOffice2, HiOutlineShieldCheck, HiOutlineDocumentText } from "react-icons/hi2";

/**
 * Footer — Premium Brand Footer matching Figma Design
 * Deep Navy Background (#0e3359), sleek typography, verified Saudi licenses,
 * and pure CSS hover effects for optimal mobile Lighthouse performance.
 */
const Footer = memo(() => {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      id="main-footer"
      dir="rtl"
      className="bg-[#0e3359] text-white pt-14 sm:pt-16 pb-10 relative overflow-hidden shadow-2xl border-t border-white/10"
      aria-label="تذييل الموقع الرسمي لمنصة إنالة"
    >
      {/* Ambient background glows (pure CSS radial gradients - zero GPU glitch) */}
      <div className="absolute top-0 right-1/4 w-80 h-80 bg-[radial-gradient(circle,rgba(85,139,175,0.15),transparent_70%)] pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-[radial-gradient(circle,rgba(245,158,11,0.1),transparent_70%)] pointer-events-none" aria-hidden="true" />

      <div className="container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* ── 1. Top Section: Brand Info + Main Nav Links ── */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 pb-10 border-b border-white/10">
          
          {/* Brand Logo & Tagline */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-right gap-4">
            <Link to="/" className="shrink-0 transition-transform duration-200 hover:scale-105" aria-label="الرئيسية منصة إنالة">
              <div className="w-14 h-14 bg-white/10 rounded-2xl p-2 border border-white/15 shadow-inner flex items-center justify-center">
                <img
                  src={Logo}
                  alt="شعار منصة إنالة الإدارية"
                  className="w-full h-full object-contain brightness-110"
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </Link>
            <div>
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  منصة إنالة
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#558baf]/30 text-[#9bc0dc] border border-[#558baf]/40">
                  سوق الخدمات الإدارية
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-md leading-relaxed font-normal">
                المنصة السعودية الأولى للخدمات الإدارية والمهنية الموثوقة لتمكين المنظمات ورواد الأعمال.
              </p>
            </div>
          </div>

          {/* Quick Nav Links (Horizontal Pills) */}
          <nav className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5" aria-label="روابط سريعة">
            {[
              { label: "الرئيسية", path: "/" },
              { label: "عن إنالة", path: "/about" },
              { label: "سوق الخدمات", path: "/category/all-services" },
              { label: "التصنيفات", path: "/categories" },
              { label: "طلب خدمة غير متوفرة", path: "/missing-services" },
              { label: "الموثوقية والاعتماد", path: "/#verified-trust-section" },
              { label: "كيف نعمل؟", path: "/#how-it-works" },
              { label: "آراء الشركاء", path: "/#testimonials-section" },
              { label: "مجتمع إنالة", path: "/community" },
              { label: "المدونة", path: "/blog" },
              { label: "الأسئلة الشائعة", path: "/faqs" },
              { label: "تواصل معنا", path: "/contact" },
            ].map((link, idx) => (
              <Link
                key={idx}
                to={link.path}
                className="px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 hover:border-white/25 text-xs sm:text-sm font-medium text-slate-200 hover:text-white transition-all duration-150 active:scale-95"
              >
                {link.label}
              </Link>
            ))}
          </nav>

        </div>

        {/* ── 2. Middle Section: Regulatory Info & Payment Badges ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 py-8 border-b border-white/10">
          
          {/* Licenses & Official Saudi Verification */}
          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-5 flex flex-col justify-between hover:bg-white/[0.09] transition-all duration-200">
            <div className="flex items-center gap-2 mb-3">
              <HiOutlineBuildingOffice2 className="w-5 h-5 text-amber-400" />
              <h4 className="text-sm font-bold text-white">
                شركة إنالة الإدارية (شركة سعودية موثقة)
              </h4>
            </div>
            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between items-center py-0.5">
                <span className="text-slate-400">السجل التجاري:</span>
                <span className="font-mono text-white font-semibold">1009193360</span>
              </div>
              <div className="flex justify-between items-center py-0.5">
                <span className="text-slate-400">الرقم الضريبي (ZATCA):</span>
                <span className="font-mono text-white font-semibold">312852606400003</span>
              </div>
              <div className="flex justify-between items-center py-0.5">
                <span className="text-slate-400">الرقم الموحد:</span>
                <span className="font-mono text-white font-semibold">7048860626</span>
              </div>
            </div>
          </div>

          {/* Saudi Business Center Official Seal */}
          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-5 flex flex-col justify-between hover:bg-white/[0.09] transition-all duration-200">
            <div className="flex items-center gap-2 mb-3">
              <HiOutlineShieldCheck className="w-5 h-5 text-emerald-400" />
              <h4 className="text-sm font-bold text-white">
                التوثيق التجاري المعتمد
              </h4>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-3">
              موثق رسمياً لدى المركز السعودي للأعمال تحت إشراف وزارة التجارة.
            </p>
            <a
              href="https://eauthenticate.saudibusiness.gov.sa/inquiry"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-between px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold hover:bg-emerald-500/25 transition-colors"
            >
              <span>رقم التوثيق: 0000161936</span>
              <span>تحقق رسمي ←</span>
            </a>
          </div>

          {/* Payment Badges (Cards & PayTabs) */}
          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-5 flex flex-col justify-between hover:bg-white/[0.09] transition-all duration-200">
            <div className="flex items-center gap-2 mb-2">
              <HiOutlineDocumentText className="w-5 h-5 text-[#558baf]" />
              <h4 className="text-sm font-bold text-white">
                بوابات دفع آمنة ومعتمدة
              </h4>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-3">
              دفع مشفر 100% يدعم بطاقات مدى، فيزا، ماستركارد، مع إصدار فواتير إلكترونية.
            </p>
            <div className="flex items-center gap-3">
              <div className="bg-white rounded-xl px-3 py-1.5 shadow-sm border border-slate-200 flex items-center justify-center h-10 w-24">
                <img
                  src={mada}
                  alt="بطاقة مدى"
                  className="max-h-7 w-auto object-contain"
                  loading="lazy"
                  width={64}
                  height={28}
                />
              </div>
              <div className="bg-white rounded-xl px-3 py-1.5 shadow-sm border border-slate-200 flex items-center justify-center h-10 w-24">
                <img
                  src={visaMastercard}
                  alt="Visa & MasterCard"
                  className="max-h-7 w-auto object-contain"
                  loading="lazy"
                  width={64}
                  height={28}
                />
              </div>
            </div>
          </div>

        </div>

        {/* ── 3. Bottom Bar: Policies & Copyright ── */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          
          {/* Legal Policies Links */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
            <Link to="/privacy" className="hover:text-white transition-colors">
              سياسة الخصوصية
            </Link>
            <span className="text-white/20">•</span>
            <Link to="/terms" className="hover:text-white transition-colors">
              شروط الاستخدام
            </Link>
            <span className="text-white/20">•</span>
            <Link to="/refund-policy" className="hover:text-white transition-colors">
              سياسة الاسترجاع
            </Link>
            <span className="text-white/20">•</span>
            <Link to="/complaints-policy" className="hover:text-white transition-colors">
              سياسة الشكاوى والنزاعات
            </Link>
            <span className="text-white/20">•</span>
            <Link to="/complaints-and-suggestions" className="hover:text-white transition-colors">
              الشكاوى والمقترحات
            </Link>
            <span className="text-white/20">•</span>
            <Link to="/contact" className="hover:text-white transition-colors">
              مركز المساعدة
            </Link>
          </div>

          {/* Copyright text */}
          <div className="text-center sm:text-left text-slate-400">
            <span>© {currentYear} منصة إنالة. جميع الحقوق محفوظة.</span>
          </div>

        </div>

      </div>
    </footer>
  );
});

Footer.displayName = "Footer";
export default Footer;
