/**
 * Centralized error handler for consistent error responses
 */

class AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res) => {
  // Log error for debugging
  console.error("Error:", {
    message: err.message,
    stack: err.stack,
    code: err.code,
    statusCode: err.statusCode,
  });

  // Default error response
  const statusCode = err.statusCode || 500;
  const code = err.code || "INTERNAL_ERROR";
  const message = err.message || "Internal server error";

  // Don't expose internal errors in production
  const isDevelopment = process.env.NODE_ENV !== "production";
  const errorMessage = isDevelopment
    ? message
    : "An error occurred processing your request";

  return {
    statusCode,
    body: JSON.stringify({
      success: false,
      error: {
        code,
        message: errorMessage,
        ...(isDevelopment && { details: err.message }),
      },
    }),
  };
};

const createError = (message, statusCode = 500, code = "INTERNAL_ERROR") => {
  return new AppError(message, statusCode, code);
};

module.exports = {
  AppError,
  errorHandler,
  createError,
};
