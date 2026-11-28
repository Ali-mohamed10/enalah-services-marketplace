/**
 * File limits and accepted types configuration
 */
export const FILE_LIMITS = {
  // Sizes in bytes
  IMAGE_MAX: 10 * 1024 * 1024, // 10MB
  AUDIO_MAX: 10 * 1024 * 1024, // 10MB
  DOC_MAX: 15 * 1024 * 1024, // 15MB
  ZIP_MAX: 20 * 1024 * 1024, // 20MB
  VIDEO_MAX: 50 * 1024 * 1024, // 50MB
};

export const ACCEPTED_TYPES = {
  IMAGE: ["image/jpeg", "image/png", "image/jpg", "image/webp"],
  VIDEO: ["video/mp4", "video/quicktime"],
  AUDIO: [
    "audio/mpeg",
    "audio/wav",
    "audio/x-m4a",
    "audio/mp4",
    "audio/aac",
    "audio/ogg",
  ],
  PDF: ["application/pdf"],
  DOC: [
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // docx
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // xlsx
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation", // pptx
  ],
  ZIP: [
    "application/zip",
    "application/x-zip-compressed",
    "application/x-rar-compressed",
    "application/vnd.rar",
  ],
};

/**
 * Get the standardized file type category
 * @param {File} file
 * @returns {'image' | 'video' | 'audio' | 'pdf' | 'doc' | 'zip' | 'unknown'}
 */
export const getFileType = (file) => {
  const { type } = file;

  if (ACCEPTED_TYPES.IMAGE.includes(type)) return "image";
  if (ACCEPTED_TYPES.VIDEO.includes(type)) return "video";
  if (ACCEPTED_TYPES.AUDIO.includes(type)) return "audio";
  if (ACCEPTED_TYPES.PDF.includes(type)) return "pdf";
  if (ACCEPTED_TYPES.DOC.includes(type)) return "doc";
  if (ACCEPTED_TYPES.ZIP.includes(type)) return "zip";

  // Fallback for some windows mime types or edge cases
  if (file.name.match(/\.(jpg|jpeg|png|webp)$/i)) return "image";
  if (file.name.match(/\.(mp4|mov)$/i)) return "video";
  if (file.name.match(/\.(mp3|wav|m4a)$/i)) return "audio";
  if (file.name.match(/\.pdf$/i)) return "pdf";
  if (file.name.match(/\.(doc|docx|xls|xlsx|ppt|pptx)$/i)) return "doc";
  if (file.name.match(/\.(zip|rar)$/i)) return "zip";

  return "unknown";
};

/**
 * Validate file size and type
 * @param {File} file
 * @returns {{valid: boolean, error: string|null}}
 */
export const validateFile = (file) => {
  if (!file) return { valid: false, error: "لم يتم اختيار ملف" };

  const type = getFileType(file);

  if (type === "unknown") {
    return { valid: false, error: "نوع الملف غير مدعوم" };
  }

  let limit = 0;
  let limitLabel = "";

  switch (type) {
    case "video":
      limit = FILE_LIMITS.VIDEO_MAX;
      limitLabel = "50 ميجا";
      break;
    case "zip":
      limit = FILE_LIMITS.ZIP_MAX;
      limitLabel = "20 ميجا";
      break;
    case "doc":
      limit = FILE_LIMITS.DOC_MAX;
      limitLabel = "15 ميجا";
      break;
    case "image":
    case "audio":
    case "pdf":
    default:
      limit = FILE_LIMITS.IMAGE_MAX; // 10MB
      limitLabel = "10 ميجا";
      break;
  }

  if (file.size > limit) {
    return {
      valid: false,
      error: `حجم الملف أكبر من المسموح به (${limitLabel})`,
    };
  }

  return { valid: true, error: null };
};
