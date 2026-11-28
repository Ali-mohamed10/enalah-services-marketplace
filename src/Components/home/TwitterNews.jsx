import { memo } from "react";
import tweet1 from "../../assets/imgs/twitter/tweet1.webp";
import tweet2 from "../../assets/imgs/twitter/tweet2.webp";
import tweet3 from "../../assets/imgs/twitter/tweet3.webp";
import logo from "../../assets/imgs/Logo.webp";
import { FaHeart, FaRetweet } from "react-icons/fa6";
import { HiBadgeCheck } from "react-icons/hi";

const POSTS = [
  {
    id: 1,
    text: "#المركز_الوطني_لتنمية_القطاع_غير_الربحي يعتمد #شركة_إنالة_الإدارية ضمن ممكنين القطاع غير الربحي في تقديم خدمات #الإسناد_الحكومي كل الشكر والتقدير للمركز",
    image: tweet1,
   
    link: "https://x.com/hd_ant1/status/2029277165838090388?s=20",
  },
  {
    id: 2,
    text: "#العمل_الحر \n#منصة_إنالة/ سوق الخدمات الإدارية والمهنية للجمعيات\n سجل كمقدم خدمة الآن وابدأ رحلتك الرقمية.",
    image: tweet2,
    date: "٢٤ مارس ٢٠٢٤",
  
    link: "https://x.com/Enalah_Com/status/2033740772466462856?s=20",
  },
  {
    id: 3,
    text: "إتفاقية شراكة تعاونية بين شركة إنالة الإدارية وحاضنة الجمعيات لتنمية المنظمات غير الربحية✨\n #حاضنة_الجمعيات_لتنمية_المنظمات_غير_الربحية",
    image: tweet3,
   
    link: "https://x.com/Enalah_Com/status/1948815081514696794?s=20",
  },
];

// Helper to style hashtags with brand color
const formatTweetText = (text) => {
  return text.split(/(\s+)/).map((part, index) => {
    if (part.startsWith("#")) {
      return (
        <span
          key={index}
          className="text-[#346888] font-bold hover:underline break-words cursor-pointer"
        >
          {part}
        </span>
      );
    }
    return part;
  });
};

/**
 * TwitterNews — Infinite Horizontal Scrolling News Marquee
 * Performance-optimized: Zero Framer Motion / Pure CSS animation with hover:pause.
 * Self-contained with smooth edge gradient fade masks.
 */
const TwitterNews = memo(() => {
  // Quadruple items array for a completely seamless infinite loop
  const marqueeList = [...POSTS, ...POSTS, ...POSTS, ...POSTS];

  return (
    <section
      id="twitter-news"
      dir="rtl"
      className="py-16 sm:py-20 lg:py-24 bg-[#FAFAFA] border-t border-slate-100 overflow-hidden relative"
      aria-label="آخر أخبار وتغطيات إنالة"
    >
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-10 sm:mb-14">
        
        {/* ── 1. Section Header ── */}
        <div className="text-center max-w-3xl mx-auto">
          {/* Top Pill Tag */}
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full badge-steel-blue-light font-semibold text-xs sm:text-sm mb-4 transition-transform duration-200 hover:scale-105">
            <span role="img" aria-label="أخبار">✨</span>
            <span>التغطيات والأخبار</span>
          </div>

          {/* Heading (H2) */}
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0e3359] leading-tight mb-3.5 tracking-tight">
            آخر أخبار وتغطيات إنالة
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            ابقوا على اطلاع دائم بآخر الشراكات، الاعتمادات، والخدمات التي نقدمها لتمكين المنظمات ورواد الأعمال.
          </p>
        </div>

      </div>

      {/* ── 2. Infinite Horizontal Scrolling Marquee ── */}
      <div className="relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] py-4">
        <div className="animate-marquee-rtl flex items-center gap-6 sm:gap-8 px-4">
          {marqueeList.map((post, index) => (
            <a
              key={`${post.id}-${index}`}
              href={post.link}
              target="_blank"
              rel="noopener noreferrer"
              className="block group shrink-0 w-[310px] sm:w-[360px] md:w-[400px] text-right"
              aria-label={`عرض منشور إكس من شركة إنالة بتاريخ ${post.date}`}
            >
              <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-md hover:shadow-2xl border border-slate-200/80 hover:border-[#558baf]/50 hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between h-full">
                
                {/* Header: Logo, Author, Verified Badge & X Icon */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-slate-50 rounded-2xl p-1.5 overflow-hidden border border-slate-100 shadow-xs group-hover:rotate-6 transition-transform duration-300 shrink-0">
                      <img
                        src={logo}
                        alt="شعار إنالة"
                        loading="lazy"
                        decoding="async"
                        width={44}
                        height={44}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-900 font-bold text-sm truncate">
                          شركة إنالة الإدارية
                        </span>
                        <HiBadgeCheck className="w-4 h-4 text-blue-500 shrink-0" aria-label="حساب موثق" />
                      </div>
                      <span className="text-slate-400 text-xs font-medium" dir="ltr">
                        @Enalah_Com
                      </span>
                    </div>
                  </div>

                  {/* X Logo */}
                  <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-slate-900 transition-colors shrink-0">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.045 4.126H5.078z" />
                    </svg>
                  </div>
                </div>

                {/* Tweet Text */}
                <p className="text-slate-700 leading-relaxed text-sm sm:text-[15px] font-medium mb-4 whitespace-pre-line line-clamp-3">
                  {formatTweetText(post.text)}
                </p>

                {/* Tweet Image */}
                <div className="relative rounded-2xl overflow-hidden mb-4 border border-slate-100 bg-slate-50 aspect-video shadow-xs">
                  <img
                    src={post.image}
                    alt="صورة المنشور"
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    decoding="async"
                    width={400}
                    height={225}
                  />
                </div>

               

              </div>
            </a>
          ))}
        </div>
      </div>

      {/* ── 3. Bottom CTA Button ── */}
      <div className="mt-10 sm:mt-12 text-center">
        <a
          href="https://twitter.com/Enalah_Com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2.5 px-8 sm:px-10 py-3.5 sm:py-4 rounded-full bg-[#0e3359] hover:bg-[#1f4358] text-white font-bold text-sm sm:text-base shadow-md hover:shadow-xl transition-all duration-200 cursor-pointer active:scale-95 group"
          aria-label="تابعنا على منصة إكس"
        >
          <span>تابعنا على منصة X</span>
          <svg className="w-4 h-4 fill-current transition-transform duration-200 group-hover:scale-110" viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.045 4.126H5.078z" />
          </svg>
        </a>
      </div>

    </section>
  );
});

TwitterNews.displayName = "TwitterNews";
export default TwitterNews;