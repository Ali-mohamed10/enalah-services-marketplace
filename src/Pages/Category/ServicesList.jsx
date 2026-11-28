import { memo } from "react";
import ServiceCard from "./ServiceCard";
import SkeletonServiceCard from "./SkeletonServiceCard";

/**
 * ServicesList — Ultra High-Performance Grid
 * Features:
 * - React.memo to eliminate redundant re-renders
 * - content-visibility: auto on each card to skip offscreen layout & paint work (native virtualization)
 * - Clean responsive grid with zero GPU layer thrashing
 */
const ServicesList = memo(({
  services,
  loading,
  loadingMore,
  lastElementRef,
  ownersMap,
}) => {
  if (loading) {
    return (
      <div className="container mx-auto px-2 md:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <SkeletonServiceCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (!services || services.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="text-6xl mb-4 opacity-50">🔍</div>
        <h3 className="text-xl font-bold text-gray-600">
          لا توجد خدمات مطابقة للبحث
        </h3>
        <p className="text-gray-500 mt-2">
          جرب تغيير خيارات التصفية أو تصفح فئات أخرى
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-2 md:px-6 py-10">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {services.map((service, index) => {
          const ownerData = ownersMap?.[service.userId] ?? null;
          const isAboveTheFold = index < 4;
          const isLast = services.length === index + 1;

          return (
            <div
              key={service.id}
              ref={isLast ? lastElementRef : undefined}
              style={{
                contentVisibility: "auto",
                containIntrinsicSize: "360px",
              }}
              className="h-full"
            >
              <ServiceCard
                service={service}
                ownerData={ownerData}
                priority={isAboveTheFold}
              />
            </div>
          );
        })}
      </div>

      {loadingMore && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-6">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonServiceCard key={i} />
          ))}
        </div>
      )}
    </div>
  );
});

ServicesList.displayName = "ServicesList";
export default ServicesList;
