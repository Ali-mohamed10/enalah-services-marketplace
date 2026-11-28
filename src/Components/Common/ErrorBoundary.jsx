import React from "react";

/**
 * Check if the error is related to dynamic import / chunk loading
 */
function isChunkLoadError(error) {
  if (!error) return false;
  const message = error.message || "";
  return (
    message.includes("Loading chunk") ||
    message.includes("Loading CSS chunk") ||
    message.includes("Failed to fetch dynamically imported module") ||
    message.includes("Importing a module script failed") ||
    message.includes("error loading dynamically imported module") ||
    message.includes("Unable to preload CSS") ||
    error.name === "ChunkLoadError"
  );
}

/**
 * Error Boundary Component
 * Catches JavaScript errors in child components and renders a fallback UI
 * Handles chunk loading errors automatically by reloading fresh assets.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    // Chunk loading errors → reload silently, don't show error UI
    if (isChunkLoadError(error)) {
      const hasReloaded = sessionStorage.getItem("chunk_error_reload");
      if (!hasReloaded) {
        sessionStorage.setItem("chunk_error_reload", "true");
        window.location.reload();
      } else {
        sessionStorage.removeItem("chunk_error_reload");
      }
      // Return null to keep current state — avoid flashing error UI
      return null;
    }

    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log to console for debugging
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  componentDidUpdate(prevProps) {
    // Reset error state when the resetKey changes (e.g., route change)
    if (
      this.state.hasError &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.handleReset();
    }
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
    });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[50vh] flex flex-col items-center justify-center p-6 text-center" dir="rtl">
          <div className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">عذراً، حدث خطأ غير متوقع</h3>
          <p className="text-xs md:text-sm text-gray-500 max-w-md mb-5">
            يرجى إعادة المحاولة أو تحديث الصفحة لمتابعة الاستخدام.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-5 py-2.5 bg-main hover:bg-main-muted text-white text-xs md:text-sm font-semibold rounded-xl transition shadow-md shadow-main/20 cursor-pointer"
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs md:text-sm font-semibold rounded-xl transition cursor-pointer"
            >
              تحديث الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
