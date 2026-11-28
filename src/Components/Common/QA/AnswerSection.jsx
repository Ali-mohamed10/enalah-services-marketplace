import { memo } from "react";
import { Link } from "react-router-dom";
import { HiOutlineArrowTopRightOnSquare } from "react-icons/hi2";

/**
 * AnswerSection — Semantic, accessible answer renderer.
 * 
 * Renders verified factual text with contextual deep-links to official platform policies.
 * Performance: Memoized with React.memo, zero heavy dependencies.
 */
const AnswerSection = memo(({ answer, actionLink, id }) => {
  if (!answer) return null;

  return (
    <div
      id={id ? `answer-${id}` : undefined}
      className="text-sm sm:text-base text-slate-700 leading-relaxed space-y-3 pt-2"
    >
      <p className="text-slate-800 leading-relaxed font-normal">
        {answer}
      </p>

      {actionLink && actionLink.url && actionLink.text && (
        <div className="pt-1">
          {actionLink.url.startsWith("http") ? (
            <a
              href={actionLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#346888] hover:text-[#0e3359] hover:underline transition-colors"
            >
              <span>{actionLink.text}</span>
              <HiOutlineArrowTopRightOnSquare className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : (
            <Link
              to={actionLink.url}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#346888] hover:text-[#0e3359] hover:underline transition-colors"
            >
              <span>{actionLink.text}</span>
              <span aria-hidden="true">←</span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
});

AnswerSection.displayName = "AnswerSection";
export default AnswerSection;
