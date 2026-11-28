import React, { useEffect } from "react";
import { Close, Download } from "@mui/icons-material";

/**
 * Lightbox Component
 * Displays an image in a full-screen modal overlay.
 *
 * Features:
 * - Backdrop dimming
 * - Centered image
 * - Close on click outside, ESC key, or Close button
 * - Focus trapping (handled naturally by fixed overlay + generic browser behavior,
 *   but for strict a11y we rely on the modal role)
 */
const Lightbox = ({ isOpen, src, alt, onClose }) => {
  // Handle ESC key and Body Scroll Lock
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEsc);
      document.body.style.overflow = "hidden"; // Prevent background scrolling
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 animate-fade-in"
      onClick={onClose} // Close on backdrop click
      role="dialog"
      aria-modal="true"
      aria-label="Image Preview"
    >
      {/* Top Actions */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-2 z-[60]">
        <button
          onClick={(e) => {
            e.stopPropagation();
            const link = document.createElement("a");
            link.href = src;
            link.download = alt || "image";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }}
          className="text-white/70 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
          title="تحميل الصورة"
        >
          <Download fontSize="large" />
        </button>

        <button
          onClick={onClose}
          className="text-white/70 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
          aria-label="Close image preview"
        >
          <Close fontSize="large" />
        </button>
      </div>

      {/* Image Container */}
      <div
        className="relative max-w-full max-h-full flex items-center justify-center overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()} // Prevent close when clicking the image itself
      >
        <img
          src={src}
          alt={alt || "Full screen preview"}
          loading="lazy"
          className="max-w-full max-h-[90vh] object-contain shadow-2xl rounded-sm select-none"
          draggable={false}
        />
      </div>
    </div>
  );
};

export default Lightbox;
