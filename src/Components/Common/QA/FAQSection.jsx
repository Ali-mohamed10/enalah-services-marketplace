import { memo, useState, useMemo, useCallback } from "react";
import QuestionList from "./QuestionList";
import { PLATFORM_QA_DATA, FAQ_TOPIC_TABS } from "../../../data/platformQnA";
import { HiOutlineMagnifyingGlass, HiXMark } from "react-icons/hi2";

/**
 * FAQSection — Master Reusable Q&A Section.
 * 
 * Features:
 * - Live instant client-side search (search in question + answer)
 * - Topic tabs filtering (buyers, sellers, non-profits, disputes, etc.)
 * - Zero Framer Motion (pure TailwindCSS)
 * - Accessible WAI-ARIA headings and disclosure
 */
const FAQSection = memo(({
  questions = PLATFORM_QA_DATA,
  categories = FAQ_TOPIC_TABS,
  title = "الأسئلة الشائعة ومركز الإجابات",
  subtitle = "إجابات مباشرة وموثقة حول آليات الضمان المالي، الدفع، سحب الأرباح، والحلول الإدارية في إنالة.",
  allowSearch = true,
  showCategories = true,
  defaultCategory = "all",
  containerClass = "max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16",
}) => {
  const [activeCategory, setActiveCategory] = useState(defaultCategory);
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery("");
  }, []);

  // Filter questions based on activeCategory and searchQuery
  const filteredQuestions = useMemo(() => {
    let result = Array.isArray(questions) ? questions : [];

    // 1. Filter by category
    if (activeCategory && activeCategory !== "all") {
      result = result.filter((q) => q.topic === activeCategory);
    }

    // 2. Filter by search query
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      result = result.filter((q) => {
        const matchQuestion = q.question?.toLowerCase().includes(query);
        const matchAnswer = q.answer?.toLowerCase().includes(query);
        return matchQuestion || matchAnswer;
      });
    }

    return result;
  }, [questions, activeCategory, searchQuery]);

  return (
    <section
      dir="rtl"
      className={containerClass}
      aria-label={title}
    >
      {/* 1. Header */}
      {(title || subtitle) && (
        <div className="text-center mb-8 sm:mb-12">
          {title && (
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0e3359] tracking-tight leading-tight mb-3">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="text-xs sm:text-sm md:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      )}

      {/* 2. Instant Search Bar (Optional) */}
      {allowSearch && (
        <div className="mb-6 sm:mb-8 max-w-xl mx-auto">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="ابحث في الأسئلة والإجابات (مثال: سحب الأرباح، الضمان المالي، الفاتورة)..."
              className="w-full pl-10 pr-11 py-3 sm:py-3.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-2xl shadow-2xs focus:outline-none focus:border-[#346888] focus:ring-2 focus:ring-[#346888]/15 transition-all text-slate-800 placeholder-slate-400"
              aria-label="البحث في الأسئلة الشائعة"
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <HiOutlineMagnifyingGlass className="w-5 h-5" aria-hidden="true" />
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                aria-label="مسح نص البحث"
              >
                <HiXMark className="w-4 h-4" />
              </button>
            )}
          </div>
          {searchQuery && (
            <div className="text-right mt-2 text-xs text-slate-500 pr-1">
              تم العثور على <span className="font-bold text-[#346888]">{filteredQuestions.length}</span> نتيجة لبحثك.
            </div>
          )}
        </div>
      )}

      {/* 3. Category Filter Tabs (Optional) */}
      {showCategories && categories.length > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 mb-6 sm:mb-8">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap ${
                  isActive
                    ? "bg-[#0e3359] text-white shadow-xs"
                    : "bg-slate-100/90 text-slate-700 hover:bg-slate-200/80"
                }`}
                aria-pressed={isActive}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      )}

      {/* 4. Questions List */}
      <QuestionList items={filteredQuestions} defaultOpenIndex={0} />
    </section>
  );
});

FAQSection.displayName = "FAQSection";
export default FAQSection;
