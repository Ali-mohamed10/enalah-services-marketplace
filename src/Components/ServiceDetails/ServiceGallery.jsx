import React, { useState, useEffect } from "react";
import { ZoomIn, Close, ChevronLeft, ChevronRight } from "@mui/icons-material";

const ServiceGallery = ({ coverImage, galleryImages = [], title = "" }) => {
  // Combine cover and gallery into one list for navigation
  const allImages = [coverImage, ...galleryImages].filter(Boolean);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Sync selected index if allImages length or coverImage changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [coverImage]);

  if (allImages.length === 0) return null;

  const currentImage = allImages[selectedIndex] || allImages[0];
  const imageAlt = title ? `${title} - صورة الخدمة الرئيسية` : "صورة الخدمة";

  const handlePrev = (e) => {
    e?.stopPropagation();
    setSelectedIndex((prev) => (prev === 0 ? allImages.length - 1 : prev - 1));
  };

  const handleNext = (e) => {
    e?.stopPropagation();
    setSelectedIndex((prev) => (prev === allImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <>
      <div className="bg-white p-3 sm:p-4 rounded-xl shadow-sm border border-gray-100 mb-6 overflow-hidden max-w-full">
        {/* Main Image Container */}
        <div
          onClick={() => setIsLightboxOpen(true)}
          className="relative w-full aspect-video max-h-[480px] rounded-lg overflow-hidden bg-gray-50 mb-4 group cursor-zoom-in flex items-center justify-center border border-gray-100"
        >
          <img
            key={currentImage}
            src={currentImage}
            alt={imageAlt}
            loading="eager"
            fetchPriority="high"
            width={1280}
            height={720}
            decoding="async"
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.01] img-sharp"
          />

          {/* Hover Zoom Overlay Badge */}
          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-medium">
            <div className="bg-black/60 backdrop-blur-xs px-4 py-2 rounded-full flex items-center gap-2 text-xs sm:text-sm shadow-md">
              <ZoomIn fontSize="small" />
              <span>اضغط لتكبير الصورة وتوضيح التفاصيل</span>
            </div>
          </div>

          {/* Navigation Arrows for Main Container (if multiple) */}
          {allImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-1.5 sm:p-2 rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                aria-label="Previous image"
              >
                <ChevronRight />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-1.5 sm:p-2 rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                aria-label="Next image"
              >
                <ChevronLeft />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails */}
        {allImages.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide max-w-full">
            {allImages.map((img, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setSelectedIndex(index)}
                className={`relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                  selectedIndex === index
                    ? "border-blue-500 ring-2 ring-blue-100"
                    : "border-transparent opacity-70 hover:opacity-100 hover:border-gray-300"
                }`}
              >
                <img
                  src={img}
                  alt={title ? `${title} — صورة ${index + 1}` : `صورة الخدمة ${index + 1}`}
                  loading="lazy"
                  width={80}
                  height={80}
                  decoding="async"
                  className="w-full h-full object-cover img-sharp"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox / Fullscreen Modal */}
      {isLightboxOpen && (
        <div
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 transition-all"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full transition-colors z-55 cursor-pointer"
            aria-label="Close"
          >
            <Close fontSize="medium" />
          </button>

          {/* Modal Main Image */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl max-h-[90vh] flex items-center justify-center w-full"
          >
            <img
              src={currentImage}
              alt={title ? `${title} - معاينة مكبرة عالية الجودة` : "معاينة مكبرة للخدمة"}
              className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl img-sharp"
            />

            {/* Modal Next / Prev Buttons */}
            {allImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/80 text-white p-2 sm:p-3 rounded-full transition-all cursor-pointer"
                  aria-label="Previous"
                >
                  <ChevronRight fontSize="large" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/80 text-white p-2 sm:p-3 rounded-full transition-all cursor-pointer"
                  aria-label="Next"
                >
                  <ChevronLeft fontSize="large" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default ServiceGallery;
