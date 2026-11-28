import { Link } from "react-router-dom";
import useServices from "../../hooks/useServices";
import useOwnersForServices from "../../hooks/useOwnersForServices";
import ServiceCard from "../../Pages/Category/ServiceCard";

/**
 * Related services in the same category.
 * Reuses useServices cache — no full-collection scan.
 */
const RelatedServices = ({
  currentServiceId,
  categoryId,
  categoryTitle,
  categoryPath,
}) => {
  const effectiveId = categoryId || "all-services";
  const { services, loading } = useServices(
    effectiveId,
    categoryTitle || null,
    false,
    8,
    "fair-rotation",
  );

  const related = (services || [])
    .filter((s) => s && s.id && s.id !== currentServiceId)
    .slice(0, 4);

  const ownersMap = useOwnersForServices(related);

  if (loading && related.length === 0) return null;
  if (related.length === 0) return null;

  return (
    <section className="mt-12 pt-8 border-t border-gray-100" aria-labelledby="related-services-heading">
      <div className="flex items-center justify-between gap-3 mb-6">
        <h2 id="related-services-heading" className="text-xl font-bold text-gray-900">
          خدمات مشابهة
        </h2>
        {categoryPath ? (
          <Link
            to={categoryPath}
            className="text-sm font-semibold text-main hover:underline"
          >
            عرض التصنيف
          </Link>
        ) : null}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {related.map((service) => (
          <ServiceCard
            key={service.id}
            service={service}
            ownerData={ownersMap[service.userId] || null}
          />
        ))}
      </div>
    </section>
  );
};

export default RelatedServices;
