import ServiceCard from "../../Pages/Category/ServiceCard";
import useOwnersForServices from "../../hooks/useOwnersForServices";

const ServicesList = ({ services }) => {
  // Batch-fetch all owners in one round
  const ownersMap = useOwnersForServices(services);

  if (!services || services.length === 0) {
    return (
      <div
        className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 text-center animate-fadeIn"
      >
        <p className="text-gray-500">لا توجد خدمات مضافة بعد.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {services.map((service, index) => (
        <ServiceCard
          key={service.id || index}
          service={service}
          ownerData={ownersMap[service.userId] || null}
          priority={index < 3}
        />
      ))}
    </div>
  );
};

export default ServicesList;
