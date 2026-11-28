import { memo } from "react";
import { SORT_OPTIONS } from "../../utils/serviceRotation";
import { FaArrowDownShortWide } from "react-icons/fa6";

/**
 * CategorySortBar — Modern, responsive sorting bar for category pages.
 * Allows users to choose between Fair Periodic Rotation (default), Newest, Rating, and Price.
 */
const CategorySortBar = memo(({ sortBy, onSortChange, totalCount = 0 }) => {
  return (
    <div className="container mx-auto px-4 md:px-6 pt-8 pb-4">
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-xs border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Right side: Count info */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-bold text-slate-800">
              {totalCount > 0 ? `${totalCount} خدمة متاحة` : "تصفح الخدمات"}
            </span>
          </div>
          <span className="hidden sm:inline-block text-slate-300">|</span>
          <span className="text-[11px] sm:text-xs text-slate-500 font-medium">
            يتم تدوير الترتيب دورياً لتكافؤ الفرص
          </span>
        </div>

        {/* Left side: Sort options */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto pb-1 md:pb-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold shrink-0 pl-1">
            <FaArrowDownShortWide className="w-3.5 h-3.5 text-[#558baf]" />
            <span>الترتيب:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SORT_OPTIONS.map((option) => {
              const isActive = sortBy === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onSortChange(option.id)}
                  className={`
                    px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer flex items-center gap-1.5 active:scale-95 shrink-0
                    ${
                      isActive
                        ? "bg-[#0e3359] text-white shadow-sm"
                        : "bg-slate-100/90 text-slate-600 hover:bg-slate-200/90 hover:text-slate-900 border border-slate-200/60"
                    }
                  `}
                  aria-pressed={isActive}
                >
                  <span className="text-xs">{option.icon}</span>
                  <span>{option.label}</span>
                  {option.badge && (
                    <span
                      className={`
                        text-[10px] px-1.5 py-0.2 rounded-md font-semibold
                        ${isActive ? "bg-amber-400 text-slate-900" : "bg-slate-200 text-slate-600"}
                      `}
                    >
                      {option.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
});

CategorySortBar.displayName = "CategorySortBar";
export default CategorySortBar;
