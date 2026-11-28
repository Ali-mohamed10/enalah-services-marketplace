import { memo, useState, useCallback, useRef, useEffect } from "react";

/**
 * Performance-optimized Image Component
 * ======================================
 * Features:
 * - Native lazy loading
 * - Async decoding
 * - Smooth fade-in on load
 * - Error fallback
 * - Explicit width/height to prevent CLS
 * - fetchpriority support for LCP images
 */
const OptimizedImage = memo(
  ({
    src,
    alt,
    className = "",
    width,
    height,
    loading = "lazy",
    decoding = "async",
    fetchPriority,
    onLoad,
    onError,
    fallback = "/placeholder.png",
    style,
    sizes,
    ...rest
  }) => {
    const [isLoaded, setIsLoaded] = useState(false);
    const [hasError, setHasError] = useState(false);
    const imgRef = useRef(null);

    // Check if the image is already cached/loaded
    useEffect(() => {
      if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
        setIsLoaded(true);
      }
    }, [src]);

    const handleLoad = useCallback(
      (e) => {
        setIsLoaded(true);
        if (onLoad) onLoad(e);
      },
      [onLoad],
    );

    const handleError = useCallback(
      (e) => {
        if (!hasError && fallback) {
          setHasError(true);
          e.target.src = fallback;
        }
        if (onError) onError(e);
      },
      [hasError, fallback, onError],
    );

    return (
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={className}
        width={width}
        height={height}
        loading={loading}
        decoding={decoding}
        fetchpriority={fetchPriority}
        sizes={sizes}
        onLoad={handleLoad}
        onError={handleError}
        style={{
          opacity: isLoaded ? 1 : 0,
          transition: "opacity 0.3s ease",
          ...style,
        }}
        {...rest}
      />
    );
  },
);

OptimizedImage.displayName = "OptimizedImage";

export default OptimizedImage;
