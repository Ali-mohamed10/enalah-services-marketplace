import { lazy } from "react";

/**
 * Wrapper around React.lazy that retries dynamic imports on failure.
 * This handles chunk loading errors (e.g., due to new deployments,
 * slow networks, or intermittent connectivity).
 *
 * @param {() => Promise} importFn - The dynamic import function
 * @param {number} retries - Number of retry attempts (default: 3)
 * @param {number} delay - Delay between retries in ms (default: 1000)
 * @returns {React.LazyExoticComponent}
 */
export default function lazyWithRetry(importFn, retries = 3, delay = 1000) {
  return lazy(() => retryImport(importFn, retries, delay));
}

/**
 * Retries a dynamic import with exponential backoff.
 */
function retryImport(importFn, retries, delay) {
  return new Promise((resolve, reject) => {
    importFn()
      .then(resolve)
      .catch((error) => {
        if (retries <= 0) {
          // All retries exhausted — reload the page as last resort
          // This handles cases where chunks are outdated after deployment
          const hasReloaded = sessionStorage.getItem("chunk_reload");
          if (!hasReloaded) {
            sessionStorage.setItem("chunk_reload", "true");
            window.location.reload();
            return;
          }
          // Already reloaded once, clear flag and reject
          sessionStorage.removeItem("chunk_reload");
          reject(error);
          return;
        }

        // Wait then retry with exponential backoff
        setTimeout(() => {
          retryImport(importFn, retries - 1, delay * 1.5)
            .then(resolve)
            .catch(reject);
        }, delay);
      });
  });
}
