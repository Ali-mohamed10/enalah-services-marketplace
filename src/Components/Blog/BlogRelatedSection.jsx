import { memo, useMemo } from "react";
import { Link } from "react-router-dom";
import { FaBookOpen, FaArrowLeft } from "react-icons/fa";
import { getArticlesForCategory } from "../../data/blog/blogArticles";
import BlogCard from "./BlogCard";

/**
 * BlogRelatedSection — Displays related informational articles inside CategoryPage.
 * Fulfills bidirectional topical linking requirements from AEO-TOPICAL-MAP.md.
 */
const BlogRelatedSection = memo(({ categoryId, categoryTitle }) => {
  const articles = useMemo(() => {
    return getArticlesForCategory(categoryId);
  }, [categoryId]);

  if (!articles || articles.length === 0) {
    return null;
  }

  return (
    <section
      className="container mx-auto px-4 md:px-6 my-12"
      aria-label="مقالات ودلائل إرشادية ذات صلة"
    >
      <div className="bg-slate-50/80 rounded-2xl border border-slate-200/80 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#558baf]/10 text-[#346888] flex items-center justify-center shrink-0">
              <FaBookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                أدلة ومقالات معرفية حول {categoryTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                تعرف على أفضل الممارسات، الفروقات التشغيلية، والاشتراطات النظامية قبل الشراء.
              </p>
            </div>
          </div>
          <Link
            to={`/blog?topic=${categoryId}`}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#346888] hover:text-[#214358] self-start sm:self-auto transition-colors"
          >
            <span>عرض كل مقالات المدونة</span>
            <FaArrowLeft className="w-3 h-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {articles.slice(0, 3).map((article) => (
            <BlogCard key={article.id} article={article} />
          ))}
        </div>
      </div>
    </section>
  );
});

BlogRelatedSection.displayName = "BlogRelatedSection";

export default BlogRelatedSection;
