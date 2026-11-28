import { memo, useState, useCallback } from "react";
import AnswerSection from "./AnswerSection";
import { HiChevronDown } from "react-icons/hi2";

/**
 * QuestionList — Accessible, performance-optimized Accordion list.
 * 
 * Complies with WAI-ARIA Accordion pattern:
 * - Proper aria-expanded, aria-controls, and role="region"
 * - Keyboard navigation friendly
 * - Zero Framer Motion; pure CSS transitions
 */
const QuestionList = memo(({ items = [], allowMultiple = false, defaultOpenIndex = 0 }) => {
  const [openIndices, setOpenIndices] = useState(() => {
    if (defaultOpenIndex === null || defaultOpenIndex < 0) return [];
    return [defaultOpenIndex];
  });

  const toggleItem = useCallback(
    (index) => {
      setOpenIndices((prev) => {
        const isOpen = prev.includes(index);
        if (allowMultiple) {
          return isOpen ? prev.filter((i) => i !== index) : [...prev, index];
        }
        return isOpen ? [] : [index];
      });
    },
    [allowMultiple],
  );

  if (!Array.isArray(items) || items.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500 text-sm">
        لا توجد أسئلة تطابق البحث المحدد.
      </div>
    );
  }

  return (
    <div className="space-y-3" role="presentation" dir="rtl">
      {items.map((item, index) => {
        const isOpen = openIndices.includes(index);
        const itemId = item.id || `qa-${index}`;
        const questionId = `faq-q-${itemId}`;
        const answerId = `faq-a-${itemId}`;

        return (
          <article
            key={itemId}
            className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
              isOpen
                ? "bg-white border-[#346888]/40 shadow-xs ring-1 ring-[#346888]/10"
                : "bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-2xs"
            }`}
          >
            <h3>
              <button
                type="button"
                id={questionId}
                aria-expanded={isOpen}
                aria-controls={answerId}
                onClick={() => toggleItem(index)}
                className="w-full text-right px-5 sm:px-6 py-4.5 font-bold text-slate-900 text-sm sm:text-base flex items-center justify-between gap-4 cursor-pointer select-none transition-colors"
              >
                <span className="flex-1 leading-snug">
                  {item.question}
                </span>

                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 ${
                    isOpen
                      ? "rotate-180 bg-[#346888]/10 text-[#346888]"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                  }`}
                  aria-hidden="true"
                >
                  <HiChevronDown className="w-4 h-4" />
                </span>
              </button>
            </h3>

            <div
              id={answerId}
              role="region"
              aria-labelledby={questionId}
              className={`transition-all duration-200 px-5 sm:px-6 ${
                isOpen
                  ? "pb-5 pt-1 border-t border-slate-100 block opacity-100"
                  : "max-h-0 hidden opacity-0"
              }`}
            >
              <AnswerSection
                id={itemId}
                answer={item.answer}
                actionLink={item.actionLink}
              />
            </div>
          </article>
        );
      })}
    </div>
  );
});

QuestionList.displayName = "QuestionList";
export default QuestionList;
