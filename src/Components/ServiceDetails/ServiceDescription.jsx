import { memo, useMemo } from "react";

/**
 * ServiceDescription — Displays the full service description with proper spacing,
 * line break preservation, and character cleanup for Arabic text.
 */
const ServiceDescription = memo(({ description }) => {
  const formattedDescription = useMemo(() => {
    if (!description || typeof description !== "string") return "";

    return description
      // Normalize escaped literal "\n" strings if any exist
      .replace(/\\n/g, "\n")
      // Normalize carriage returns
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      // Remove invisible zero-width spaces that stick words together
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      // Ensure space after punctuation (period, colon, semicolon, Arabic comma) if followed directly by an Arabic character on the same line
      .replace(/([.:؛،])([ء-ي])/g, "$1 $2")
      .trim();
  }, [description]);

  if (!formattedDescription) return null;

  return (
    <div className="bg-white p-5 sm:p-7 rounded-2xl shadow-xs border border-slate-100 mb-6 text-right">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
        <span className="w-1.5 h-5 rounded-full bg-[#346888]" aria-hidden="true" />
        <h2 className="text-lg sm:text-xl font-bold text-gray-900">تفاصيل ووصف الخدمة</h2>
      </div>
      <div className="text-slate-800 text-[15px] sm:text-base leading-relaxed sm:leading-loose whitespace-pre-line break-words font-normal">
        {formattedDescription}
      </div>
    </div>
  );
});

ServiceDescription.displayName = "ServiceDescription";
export default ServiceDescription;
