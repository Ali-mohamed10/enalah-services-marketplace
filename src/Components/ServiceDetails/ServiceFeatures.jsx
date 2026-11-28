import React from "react";
import { CheckCircle, CardGiftcard } from "@mui/icons-material";

const ServiceFeatures = ({ features = [], receive = [] }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
      {/* Features List */}
      {features.length > 0 && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <CheckCircle className="text-green-500" />
            مميزات الخدمة
          </h3>
          <ul className="space-y-3">
            {features.map((feature, index) => (
              <li key={index} className="flex items-start gap-3 text-gray-600">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 shrink-0" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* What you receive List */}
      {receive.length > 0 && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <CardGiftcard className="text-blue-500" />
            ما الذي ستحصل عليه؟
          </h3>
          <ul className="space-y-3">
            {receive.map((item, index) => (
              <li key={index} className="flex items-start gap-3 text-gray-600">
                <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ServiceFeatures;
