import { useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import {
  FaClock,
  FaCalendarAlt,
  FaUserTie,
  FaArrowRight,
  FaListUl,
  FaCheckCircle,
  FaLightbulb,
  FaQuestionCircle,
  FaChevronDown,
  FaExternalLinkAlt,
} from "react-icons/fa";
import { getArticleBySlug, getRelatedArticles } from "../../data/blog/blogArticles";
import BlogCard from "../../Components/Blog/BlogCard";
import SEO from "../../Components/SEO/SEO";
import Breadcrumbs from "../../Components/SEO/Breadcrumbs";
import {
  generateArticleSchema,
  generateBreadcrumbSchema,
  generateFAQSchema,
} from "../../data/seoConfig";

const BlogArticle = () => {
  const { slug } = useParams();
  const article = useMemo(() => getArticleBySlug(slug), [slug]);
  const relatedArticles = useMemo(() => getRelatedArticles(slug, 3), [slug]);

  // Breadcrumbs: الرئيسية > المدونة > المحور > المقال
  const breadcrumbsList = useMemo(() => {
    if (!article) {
      return [
        { name: "الرئيسية", url: "/" },
        { name: "المدونة", url: "/blog" },
      ];
    }
    return [
      { name: "الرئيسية", url: "/" },
      { name: "المدونة", url: "/blog" },
      {
        name: article.pillarName,
        url:
          article.pillarId === "buyer-journey" || article.pillarId === "seller-growth"
            ? `/blog?topic=${article.pillarId}`
            : `/category/${article.pillarId}`,
      },
      { name: article.title, url: `/blog/${article.slug}` },
    ];
  }, [article]);

  const breadcrumbSchema = useMemo(
    () => generateBreadcrumbSchema(breadcrumbsList),
    [breadcrumbsList],
  );

  const articleSchema = useMemo(() => {
    if (!article) return null;
    return generateArticleSchema({ article, url: `/blog/${article.slug}` });
  }, [article]);

  const faqSchema = useMemo(() => {
    if (!article?.faqs?.length) return null;
    return generateFAQSchema(article.faqs);
  }, [article]);

  // If article not found
  if (!article) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center py-20 px-4">
        <SEO
          title="المقال غير موجود | مدونة إنالة"
          description="عذراً، المقال الذي تبحث عنه غير موجود أو تم نقله."
          noIndex={true}
        />
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
          <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
            <FaQuestionCircle className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">
            المقال غير موجود
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
            عذراً، قد يكون الرابط خاطئاً أو تم تحديث عنوان المقال. يمكنك الرجوع
            إلى مركز مقالات المدونة للبحث عما تحتاجه.
          </p>
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#346888] hover:bg-[#214358] text-white text-xs sm:text-sm font-bold transition-all"
          >
            <FaArrowRight className="w-3 h-3" />
            <span>العودة إلى المدونة</span>
          </Link>
        </div>
      </div>
    );
  }

  const structuredDataList = [breadcrumbSchema, articleSchema, faqSchema].filter(
    Boolean,
  );

  return (
    <div className="min-h-screen bg-slate-50/70 pb-20">
      <SEO
        title={article.seoTitle || article.title}
        description={article.metaDescription || article.summary}
        canonicalUrl={`/blog/${article.slug}`}
        ogType="article"
        publishedTime={article.publishedAt}
        modifiedTime={article.modifiedAt || article.publishedAt}
        structuredData={structuredDataList}
      />

      {/* Breadcrumbs Navigation */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="container mx-auto max-w-4xl px-4 py-3">
          <Breadcrumbs items={breadcrumbsList} />
        </div>
      </div>

      <main className="container mx-auto max-w-4xl px-4 pt-8">
        <article>
          {/* Article Header */}
          <header className="mb-8">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <Link
                to={
                  article.pillarId === "buyer-journey" ||
                  article.pillarId === "seller-growth"
                    ? `/blog?topic=${article.pillarId}`
                    : `/category/${article.pillarId}`
                }
                className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#558baf]/15 text-[#346888] border border-[#558baf]/25 hover:bg-[#558baf]/25 transition-colors"
              >
                {article.pillarName}
              </Link>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-500 font-medium">
                استعلام مستهدف: {article.targetQuery}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 leading-tight mb-4 tracking-tight">
              {article.title}
            </h1>

            {/* Author & Meta Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-y border-slate-200 text-xs text-slate-600">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-700">
                  <FaUserTie className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">
                    {article.author.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {article.author.role}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <FaCalendarAlt className="w-3 h-3 text-slate-400" />
                  <span>تاريخ النشر: {article.publishedAt}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FaClock className="w-3 h-3 text-slate-400" />
                  <span>وقت القراءة: {article.readingTime}</span>
                </span>
              </div>
            </div>
          </header>

          {/* Answer-First Box (AEO Optimization Anchor) */}
          <section
            className="mb-8 p-5 sm:p-6 rounded-2xl bg-[#558baf]/10 border-2 border-[#558baf]/30 shadow-xs"
            aria-label="خلاصة الإجابة المباشرة"
          >
            <div className="flex items-center gap-2 text-[#346888] font-bold text-sm mb-2">
              <FaLightbulb className="w-4 h-4 text-amber-500" />
              <span>الإجابة المباشرة والخلاصة:</span>
            </div>
            <p className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed">
              {article.summary}
            </p>
          </section>

          {/* Table of Contents */}
          {article.tableOfContents && article.tableOfContents.length > 0 && (
            <nav
              className="mb-10 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs"
              aria-label="فهرس محتويات المقال"
            >
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm mb-3">
                <FaListUl className="w-3.5 h-3.5 text-[#346888]" />
                <span>محتويات هذا الدليل:</span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-slate-700">
                {article.tableOfContents.map((item, idx) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="inline-flex items-start gap-2 hover:text-[#346888] transition-colors py-0.5"
                    >
                      <span className="text-slate-400 font-mono text-xs mt-0.5">
                        {idx + 1}.
                      </span>
                      <span>{item.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {/* Article Body Content Sections */}
          <div className="prose prose-slate max-w-none space-y-10 text-slate-800">
            {article.content.map((sec) => (
              <section key={sec.id} id={sec.id} className="scroll-mt-20">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 pb-2 mb-4 border-b border-slate-200/80">
                  {sec.heading}
                </h2>

                {sec.text && (
                  <div className="text-sm sm:text-base leading-relaxed whitespace-pre-line mb-4 text-slate-700">
                    {sec.text}
                  </div>
                )}

                {/* Bullets List */}
                {sec.bullets && (
                  <ul className="space-y-2.5 my-4 pr-1">
                    {sec.bullets.map((bullet, bIdx) => (
                      <li
                        key={bIdx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
                      >
                        <FaCheckCircle className="w-3.5 h-3.5 text-[#346888] shrink-0 mt-1" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Table Component */}
                {sec.table && (
                  <div className="my-6 overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-right text-xs sm:text-sm">
                      <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                        <tr>
                          {sec.table.headers.map((h, hIdx) => (
                            <th key={hIdx} className="p-3.5 whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {sec.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-50/80 transition-colors">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`p-3.5 text-slate-700 ${
                                  cIdx === 0 ? "font-semibold text-slate-900" : ""
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* FAQs Accordion / List (AEO Schema Support) */}
          {article.faqs && article.faqs.length > 0 && (
            <section
              className="mt-14 pt-8 border-t border-slate-200"
              aria-label="الأسئلة الشائعة حول المقال"
            >
              <div className="flex items-center gap-2 mb-6">
                <FaQuestionCircle className="w-5 h-5 text-[#346888]" />
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  الأسئلة الشائعة وإجاباتها
                </h2>
              </div>

              <div className="space-y-4">
                {article.faqs.map((faq, fIdx) => (
                  <div
                    key={fIdx}
                    className="bg-white rounded-xl border border-slate-200 p-5"
                  >
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-2">
                      {faq.question}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Internal Linking & In-Platform Actions */}
          {article.internalLinks && article.internalLinks.length > 0 && (
            <section
              className="mt-12 p-6 rounded-2xl bg-gradient-to-r from-slate-900 to-[#1c4870] text-white"
              aria-label="روابط وخدمات ذات صلة على المنصة"
            >
              <h3 className="text-base sm:text-lg font-bold mb-2">
                روابط وخدمات موصى بها على منصة إنالة:
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mb-4">
                انتقل مباشرة للخدمات أو المقالات المعنية لإنجاز طلبك بضمان مالي:
              </p>
              <ul className="flex flex-wrap gap-2.5">
                {article.internalLinks.map((link, lIdx) => (
                  <li key={lIdx}>
                    <Link
                      to={link.url}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs sm:text-sm font-semibold transition-all active:scale-95"
                    >
                      <span>{link.title}</span>
                      <FaExternalLinkAlt className="w-2.5 h-2.5 text-amber-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Related Articles in Same Topic */}
          {relatedArticles.length > 0 && (
            <section className="mt-16" aria-label="مقالات أخرى قد تهمك">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  مقالات أخرى ذات صلة قد تهمك
                </h2>
                <Link
                  to="/blog"
                  className="text-xs font-bold text-[#346888] hover:underline"
                >
                  تصفح جميع المقالات
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {relatedArticles.map((rel) => (
                  <BlogCard key={rel.id} article={rel} />
                ))}
              </div>
            </section>
          )}
        </article>
      </main>
    </div>
  );
};

export default BlogArticle;
