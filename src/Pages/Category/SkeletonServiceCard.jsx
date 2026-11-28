const SkeletonServiceCard = () => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-pulse flex flex-col h-full relative">
      <div className="h-48 bg-gray-200 w-full"></div>
      <div className="p-4 flex flex-col grow">
        <div className="h-5 bg-gray-200 rounded w-3/4 mb-3"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-auto"></div>
        
        <div className="pt-4 border-t border-gray-50 mt-4 flex items-center justify-between">
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          <div className="h-5 bg-gray-200 rounded w-1/3"></div>
        </div>
      </div>
    </div>
  );
};

export default SkeletonServiceCard;
