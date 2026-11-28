import { Link } from "react-router-dom";

/**
 * Visible breadcrumb navigation (semantic + accessible).
 * Pair with generateBreadcrumbSchema() only when items match this UI.
 */
const Breadcrumbs = ({ items = [], className = "", variant = "default" }) => {
  if (!Array.isArray(items) || items.length === 0) return null;

  const isLight = variant === "light";

  return (
    <nav
      aria-label="مسار التنقل"
      className={`text-sm ${isLight ? "text-white/75" : "text-gray-500"} ${className}`}
    >
      <ol className="flex flex-wrap items-center gap-1.5 list-none m-0 p-0">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const key = `${item.url || item.name}-${index}`;

          return (
            <li key={key} className="inline-flex items-center gap-1.5">
              {index > 0 ? (
                <span
                  className={`${isLight ? "text-white/35" : "text-gray-300"} select-none`}
                  aria-hidden="true"
                >
                  /
                </span>
              ) : null}
              {isLast || !item.url ? (
                <span
                  className={`${isLight ? "text-white font-semibold" : "text-gray-700 font-medium"} line-clamp-1 max-w-[14rem] sm:max-w-xs`}
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.name}
                </span>
              ) : (
                <Link
                  to={item.url}
                  className={`${isLight ? "hover:text-white transition-colors" : "hover:text-main transition-colors"} line-clamp-1 max-w-[10rem] sm:max-w-[14rem]`}
                >
                  {item.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
