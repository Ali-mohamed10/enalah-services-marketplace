import { useState, useEffect, useRef } from "react";

/**
 * useIntersectionObserver
 *
 * Returns a [ref, isVisible] tuple.
 * Attaches a native IntersectionObserver to the ref element.
 * Once the element enters the viewport, isVisible becomes true
 * and the observer disconnects (one-shot).
 *
 * Use this to defer Firebase fetches or heavy renders until the
 * section actually scrolls into view — critical for LCP/TTI on mobile.
 *
 * @param {IntersectionObserverInit} options
 * @returns {[React.RefObject, boolean]}
 */
export function useIntersectionObserver(options = {}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || isVisible) return; // already visible, skip

    // Fallback: if IntersectionObserver not supported, show immediately
    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect(); // one-shot — stop observing after first trigger
        }
      },
      {
        rootMargin: "200px 0px", // start loading 200px before entering viewport
        threshold: 0,
        ...options,
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isVisible, options]);

  return [ref, isVisible];
}

export default useIntersectionObserver;
