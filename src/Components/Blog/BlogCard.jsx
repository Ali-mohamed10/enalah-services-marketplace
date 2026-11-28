import { memo } from "react";
import { Link } from "react-router-dom";
import { FaClock, FaCalendarAlt, FaArrowLeft } from "react-icons/fa";

/**
 * BlogCard — Performance-optimized article card component.
 * Uses Tailwind CSS transitions without heavy animation libraries.
 */
const BlogCard = memo(({ article }) => {
  if (!article) return null;

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/80 hover:border-[#558baf]/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col h-full overflow-hidden">
      <div className="p-5 sm:p-6 flex flex-col flex-1">
        {/* Meta badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#558baf]/10 text-[#346888] border border-[#558baf]/20 whitespace-nowrap shrink-0">
            {article.pillarName}
          </span>
          <div className="flex items-center gap-2.5 text-xs text-slate-500 whitespace-nowrap shrink-0">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <FaClock className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="whitespace-nowrap">{article.readingTime}</span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <FaCalendarAlt className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="whitespace-nowrap">{article.publishedAt}</span>
            </span>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-[#346888] transition-colors leading-snug mb-2.5">
          <Link
            to={`/blog/${article.slug}`}
            className="focus:outline-hidden focus:underline"
          >
            {article.title}
          </Link>
        </h3>

        {/* Excerpt / Summary */}
        <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed mb-4 flex-1">
          {article.summary}
        </p>

        {/* Target query tag & Read More link */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between mt-auto">
          <span className="text-[11px] text-slate-500 font-medium truncate max-w-[60%]">
            استعلام: {article.targetQuery}
          </span>
          <Link
            to={`/blog/${article.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#346888] group-hover:text-[#214358] transition-colors"
            aria-label={`اقرأ مقال: ${article.title}`}
          >
            <span>اقرأ المقال</span>
            <FaArrowLeft className="w-2.5 h-2.5 transition-transform duration-150 group-hover:-translate-x-1" />
          </Link>
        </div>
      </div>
    </article>
  );
});

BlogCard.displayName = "BlogCard";

export default BlogCard;
