import { validateFile, getFileType } from "./files";
import { compressImage } from "./imageCompression";

/**
 * Convert generic file or blob to Base64 (useful for legacy parts)
 * @param {File|Blob} file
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
 * Convert Blob to Base64 (alias for fileToBase64 for clarity)
 * @param {Blob} blob
 * @returns {Promise<string>} Base64 string
 */
export const blobToBase64 = fileToBase64;

/**
 * Process file: Validate -> Compress (if image) -> Return File object & Preview URL
 * @param {File} file
 * @returns {Promise<{file: File, preview: string, type: string, fileName: string, fileSize: number}>}
 */
export const processFile = async (file) => {
  const validation = validateFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const type = getFileType(file);
  let processedFile = file;

  if (type === "image") {
    try {
      processedFile = await compressImage(file);
    } catch (e) {
      console.warn("Failed to compress image with browser-image-compression, using original file", e);
      processedFile = file;
    }
  }

  // Create local object URL for preview (fast, memory-efficient)
  const preview = URL.createObjectURL(processedFile);

  return {
    file: processedFile,
    preview,
    type,
    fileName: processedFile.name,
    fileSize: processedFile.size,
  };
};

