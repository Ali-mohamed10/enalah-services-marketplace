/**
 * Toast Notification Utility
 * Simple toast notification system using React state
 */

import React from "react";
import { createRoot } from "react-dom/client";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import WarningIcon from "@mui/icons-material/Warning";
import CloseIcon from "@mui/icons-material/Close";

let toastContainer = null;
let toastQueue = [];
let currentToast = null;

/**
 * Initialize toast container
 */
const initToastContainer = () => {
  if (toastContainer) return;

  const div = document.createElement("div");
  div.id = "toast-container";
  div.className = "fixed top-6 left-1/2 z-[9999] pointer-events-none";
  document.body.appendChild(div);

  toastContainer = createRoot(div);
};

/**
 * Show toast notification
 * @param {string} message - Toast message
 * @param {string} type - "success" | "error" | "info"
 * @param {number} duration - Duration in milliseconds (default: 5000)
 */
export const showToast = (message, type = "success", duration = 5000) => {
  initToastContainer();

  const toast = {
    id: Date.now(),
    message,
    type,
    duration,
  };

  toastQueue.push(toast);
  processToastQueue();
};

/**
 * Process toast queue
 */
const processToastQueue = () => {
  if (currentToast || toastQueue.length === 0) return;

  currentToast = toastQueue.shift();
  renderToast();

  setTimeout(() => {
    hideToast();
  }, currentToast.duration);
};

/**
 * Hide current toast with animation
 */
const hideToast = () => {
  if (!currentToast) return;
  
  // Re-render with exit animation class
  renderToast(true);
  
  setTimeout(() => {
    currentToast = null;
    renderToast();
    // Process next toast if available
    if (toastQueue.length > 0) {
      setTimeout(processToastQueue, 300);
    }
  }, 300); // Wait for toastOut animation (0.3s)
};

/**
 * Render current toast
 */
const renderToast = (isExiting = false) => {
  if (!toastContainer) return;

  const ToastComponent = () => {
    if (!currentToast) return null;

    return (
      <div
        className={`pointer-events-auto px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 min-w-[300px] max-w-[500px] justify-between transition-all duration-300 ${
          isExiting ? "animate-toast-out" : "animate-toast-in"
        } ${
          currentToast.type === "error"
            ? "bg-red-500 text-white"
            : currentToast.type === "info"
              ? "bg-blue-500 text-white"
              : "bg-green-500 text-white"
        }`}
      >
        <div className="flex items-center gap-2 flex-1">
          {currentToast.type === "error" ? (
            <WarningIcon className="text-white" />
          ) : currentToast.type === "info" ? (
            <WarningIcon className="text-white" />
          ) : (
            <CheckCircleIcon className="text-white" />
          )}
          <span className="font-bold text-sm">{currentToast.message}</span>
        </div>
        <button
          onClick={() => {
            hideToast();
          }}
          className="text-white/80 hover:text-white transition-colors ml-2"
        >
          <CloseIcon fontSize="small" />
        </button>
      </div>
    );
  };

  toastContainer.render(React.createElement(ToastComponent));
};

// Export convenience functions
export const toast = {
  success: (message, duration) => showToast(message, "success", duration),
  error: (message, duration) => showToast(message, "error", duration),
  info: (message, duration) => showToast(message, "info", duration),
};
