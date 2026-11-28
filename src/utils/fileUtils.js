/**
 * Utility functions for file handling, validation, and conversion.
 */

export const FILE_LIMITS = {
  MAX_SIZE_MB: 25,
  MAX_SIZE_BYTES: 25 * 1024 * 1024,
  ACCEPTED_TYPES: {
    IMAGE: ["image/jpeg", "image/png", "image/jpg", "image/webp"],
    VIDEO: ["video/mp4", "video/quicktime"], // quicktime is .mov
    AUDIO: ["audio/mpeg", "audio/wav", "audio/x-m4a", "audio/mp4"], // m4a often comes as audio/mp4 or x-m4a
  },
};

/**
 * Validate file size and type.
 * @param {File} file
 * @returns {Object} { valid: boolean, error: string | null }
 */
export const validateFile = (file) => {
  if (!file) return { valid: false, error: "لم يتم اختيار ملف" };

  if (file.size > FILE_LIMITS.MAX_SIZE_BYTES) {
    return {
      valid: false,
      error: "حجم الملف كبير جدًا، الحد الأقصى 25 ميجا",
    };
  }

  const isImage = FILE_LIMITS.ACCEPTED_TYPES.IMAGE.includes(file.type);
  const isVideo = FILE_LIMITS.ACCEPTED_TYPES.VIDEO.includes(file.type);
  const isAudio = FILE_LIMITS.ACCEPTED_TYPES.AUDIO.includes(file.type);

  if (!isImage && !isVideo && !isAudio) {
    return {
      valid: false,
      error: "نوع الملف غير مدعوم",
    };
  }

  return { valid: true, error: null };
};

/**
 * Get file type string for message.
 * @param {File} file
 * @returns {'image' | 'video' | 'audio' | 'unknown'}
 */
export const getFileType = (file) => {
  if (FILE_LIMITS.ACCEPTED_TYPES.IMAGE.includes(file.type)) return "image";
  if (FILE_LIMITS.ACCEPTED_TYPES.VIDEO.includes(file.type)) return "video";
  if (FILE_LIMITS.ACCEPTED_TYPES.AUDIO.includes(file.type)) return "audio";
  return "unknown";
};

/**
 * Compress image if needed (resize to max 1080px).
 * @param {File} file
 * @returns {Promise<string>} Base64 string
 */
export const compressImage = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        const MAX_DIMENSION = 1080;

        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height *= MAX_DIMENSION / width;
            width = MAX_DIMENSION;
          } else {
            width *= MAX_DIMENSION / height;
            height = MAX_DIMENSION;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        // Compress to JPEG with 0.8 quality
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

/**
 * Convert file to Base64 (for video/audio).
 * @param {File} file
 * @returns {Promise<string>} Base64 string
 */
export const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
};

/**
 * Process file: Validate, Compress (if image), Convert to Base64.
 * @param {File} file
 * @returns {Promise<{base64: string, type: string}>}
 */
export const processFile = async (file) => {
  const validation = validateFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const type = getFileType(file);
  let base64 = "";

  if (type === "image") {
    base64 = await compressImage(file);
  } else {
    base64 = await fileToBase64(file);
  }

  return { base64, type };
};
