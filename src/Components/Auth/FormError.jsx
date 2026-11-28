import React from "react";

/**
 * FormError component to display error messages in the UI
 * Supports both 'message' and 'error' props for backward compatibility
 * @param {string} message - Error message to display
 * @param {string} error - Alternative prop name for error message
 */
const FormError = React.memo(function FormError({ message, error }) {
  const errorMessage = message || error;

  if (!errorMessage) return null;

  return (
    <div
      className="mt-2 mb-4 rounded-md bg-danger-soft border border-danger-border px-4 py-3 text-sm text-danger text-right"
      dir="rtl"
      role="alert"
      aria-live="polite"
    >
      {errorMessage}
    </div>
  );
});

export default FormError;
