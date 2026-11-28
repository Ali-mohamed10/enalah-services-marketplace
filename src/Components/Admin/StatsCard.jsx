import CountUp from "react-countup";

const StatsCard = ({
  title,
  value,
  icon: Icon,
  color,
  prefix = "",
  suffix = "",
  onClick,
  loading = false,
}) => {
  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    green: "from-green-500 to-green-600",
    orange: "from-orange-500 to-orange-600",
    purple: "from-purple-500 to-purple-600",
    red: "from-red-500 to-red-600",
    teal: "from-teal-500 to-teal-600",
    indigo: "from-indigo-500 to-indigo-600",
    pink: "from-pink-500 to-pink-600",
  };

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden animate-fade-up ${
        onClick && !loading ? "cursor-pointer hover:scale-[1.02] hover:-translate-y-1" : ""
      }`}
    >
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div
            className={`p-3 rounded-xl bg-linear-to-br ${colorClasses[color]} shadow-lg`}
          >
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
        <h3 className="text-sm font-medium text-gray-600 mb-2">{title}</h3>
        <div className="flex items-baseline gap-2">
          {loading ? (
            <div className="h-8 w-24 bg-gray-200 rounded animate-pulse"></div>
          ) : (
            <>
              {prefix && (
                <span className="text-2xl font-bold text-gray-900">{prefix}</span>
              )}
              <p className="text-3xl font-bold text-gray-900">
                <CountUp end={value} duration={2} separator="," />
              </p>
              {suffix && (
                <span className="text-lg font-semibold text-gray-600">
                  {suffix}
                </span>
              )}
            </>
          )}
        </div>
      </div>
      <div className={`h-1 bg-linear-to-r ${colorClasses[color]}`}></div>
    </div>
  );
};

export default StatsCard;
