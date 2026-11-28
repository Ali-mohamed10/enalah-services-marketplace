import React from "react";

const AboutSection = ({ about }) => {
  return (
    <div
      className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 animate-fadeIn"
    >
      <h2 className="text-xl font-bold text-gray-800 mb-4 border-b border-gray-100 pb-2">
        نبذة عني
      </h2>
      <div className="text-gray-600 leading-relaxed whitespace-pre-line">
        {about ? (
          about
        ) : (
          <p className="text-gray-400 italic">
            لم يقم المستخدم بكتابة نبذة بعد.
          </p>
        )}
      </div>
    </div>
  );
};

export default AboutSection;
