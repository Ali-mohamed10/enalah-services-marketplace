import imageCompression from "browser-image-compression";

/**
 * Validates whether an image file is acceptable for upload.
 * @param {File} file
 * @param {number} maxSizeBytes - default 5MB
 * @returns {{ valid: boolean, error?: string }}
 */
export const validateImageFile = (file, maxSizeBytes = 10 * 1024 * 1024) => {
  if (!file) return { valid: false, error: "لم يتم تحديد أي ملف" };

  const validTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
  if (!validTypes.includes(file.type) && !file.type.startsWith("image/")) {
    return {
      valid: false,
      error: "نوع الملف غير مدعوم. يرجى رفع صورة بصيغة JPG أو PNG أو WebP",
    };
  }

  if (file.size > maxSizeBytes) {
    const sizeMB = (maxSizeBytes / (1024 * 1024)).toFixed(0);
    return {
      valid: false,
      error: `حجم الصورة يتجاوز الحد المسموح به (${sizeMB} ميجابايت)`,
    };
  }

  return { valid: true };
};

/**
 * Compresses an image file and converts it to WebP format, returning a compressed File object.
 * Avoids redundant re-compression if already processed.
 *
 * @param {File} imageFile - The original image file.
 * @param {number|object} optionsOrMaxSizeMB - Maximum size in MB (default: 0.3) or options object.
 * @param {number} maxWidthOrHeight - Maximum width or height (default: 1200).
 * @param {number} initialQuality - Quality 0..1 (default: 0.82).
 * @returns {Promise<File>} - The compressed image File object.
 */
export const compressImage = async (
  imageFile,
  optionsOrMaxSizeMB = 0.3,
  maxWidthOrHeight = 1200,
  initialQuality = 0.82,
) => {
  if (!imageFile) throw new Error("No image file provided");

  // Prevent redundant compression if file was already compressed by our pipeline
  if (imageFile._isCompressed) {
    return imageFile;
  }

  // If already WebP and small enough, skip re-compression to prevent generational artifacts
  const isWebp =
    imageFile.type === "image/webp" ||
    imageFile.name?.toLowerCase().endsWith(".webp");
  const targetBytes =
    typeof optionsOrMaxSizeMB === "number"
      ? optionsOrMaxSizeMB * 1024 * 1024
      : 350 * 1024;
  if (isWebp && imageFile.size <= targetBytes) {
    Object.defineProperty(imageFile, "_isCompressed", {
      value: true,
      writable: false,
    });
    return imageFile;
  }

  let maxSizeMB = 0.3;
  let maxDim = maxWidthOrHeight;
  let quality = initialQuality;

  if (typeof optionsOrMaxSizeMB === "object" && optionsOrMaxSizeMB !== null) {
    maxSizeMB = optionsOrMaxSizeMB.maxSizeMB ?? 0.3;
    maxDim = optionsOrMaxSizeMB.maxWidthOrHeight ?? 1200;
    quality = optionsOrMaxSizeMB.initialQuality ?? 0.82;
  } else if (typeof optionsOrMaxSizeMB === "number") {
    maxSizeMB = optionsOrMaxSizeMB;
  }

  const options = {
    maxSizeMB,
    maxWidthOrHeight: maxDim,
    useWebWorker: true,
    fileType: "image/webp",
    initialQuality: quality,
    alwaysKeepResolution: false,
  };

  try {
    const compressedBlob = await imageCompression(imageFile, options);

    // Generate safe clean filename with .webp extension
    const baseName = (imageFile.name || "image")
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 50);
    const webpName = `${baseName || "image"}.webp`;

    const compressedFile = new File([compressedBlob], webpName, {
      type: "image/webp",
      lastModified: Date.now(),
    });

    Object.defineProperty(compressedFile, "_isCompressed", {
      value: true,
      writable: false,
    });
    return compressedFile;
  } catch (error) {
    console.warn("Client-side image compression fallback to original:", error);
    // Return original image if compression fails (e.g., in unsupported environment)
    return imageFile;
  }
};

/**
 * Service Cover preset: target ~100-250KB, max 1200px width/height
 */
export const compressServiceCover = (file) =>
  compressImage(file, {
    maxSizeMB: 0.25,
    maxWidthOrHeight: 1200,
    initialQuality: 0.82,
  });

/**
 * Service Gallery preset: target ~100-250KB, max 1200px width/height
 */
export const compressServiceGallery = (file) =>
  compressImage(file, {
    maxSizeMB: 0.25,
    maxWidthOrHeight: 1200,
    initialQuality: 0.82,
  });

/**
 * Thumbnail preset: target ~50-100KB, max 600px width/height
 */
export const compressThumbnail = (file) =>
  compressImage(file, {
    maxSizeMB: 0.1,
    maxWidthOrHeight: 600,
    initialQuality: 0.8,
  });

/**
 * Compresses an image file to WebP and returns it as a Base64 string. (Legacy helper)
 */
export const compressImageToBase64 = async (
  imageFile,
  maxSizeMB = 0.3,
  maxWidthOrHeight = 1200,
) => {
  try {
    const compressedFile = await compressImage(
      imageFile,
      maxSizeMB,
      maxWidthOrHeight,
    );
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(compressedFile);
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  } catch (error) {
    console.error("Image compression to base64 error:", error);
    throw error;
  }
};
