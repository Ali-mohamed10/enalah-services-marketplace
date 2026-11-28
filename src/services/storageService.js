import { supabase, publicStorageUrl, splitStoragePath } from "../lib/supabaseClient";

const PRIVATE_BUCKETS = new Set(["chat", "verification"]);
export const SIGNED_URL_DURATION = 60 * 60 * 24 * 365 * 5; // 5 years

/**
 * Creates a signed URL for a file in a private bucket.
 * @param {string} bucket
 * @param {string} objectPath
 * @param {number} expiresIn - duration in seconds (defaults to 5 years)
 * @returns {Promise<string>}
 */
export const getSignedUrl = async (
  bucket,
  objectPath,
  expiresIn = SIGNED_URL_DURATION,
) => {
  const cleanPath = String(objectPath).replace(/^\//, "");
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(cleanPath, expiresIn);

  if (error) {
    console.error(`Error creating signed URL for ${bucket}/${cleanPath}:`, error);
    throw error;
  }
  return data.signedUrl;
};

/**
 * Uploads a file to Supabase Storage.
 * @param {File|Blob} file
 * @param {string} path - e.g. 'profile-images/userId/avatar.webp'
 * @returns {Promise<string>} public or signed URL
 */
export const uploadFile = async (file, path) => {
  if (!file) throw new Error("لم يتم تحديد أي ملف للرفع");

  const { bucket, objectPath } = splitStoragePath(path);
  if (!bucket || !objectPath) {
    throw new Error("Invalid storage path");
  }

  const contentType = file.type || "image/webp";
  const { error } = await supabase.storage.from(bucket).upload(objectPath, file, {
    contentType,
    upsert: true,
    cacheControl: "31536000",
  });

  if (error) {
    console.error("Supabase Storage Upload Error:", error);
    throw error;
  }

  if (PRIVATE_BUCKETS.has(bucket)) {
    return getSignedUrl(bucket, objectPath);
  }

  return publicStorageUrl(bucket, objectPath);
};

/**
 * Uploads a base64 string by converting to a Blob.
 */
export const uploadBase64 = async (
  base64Str,
  path,
  contentType = "image/webp",
) => {
  if (!base64Str) throw new Error("لم يتم تحديد أي بيانات للرفع");

  const base64Data = base64Str.includes(",")
    ? base64Str.split(",")[1]
    : base64Str;

  let actualContentType = contentType;
  if (base64Str.startsWith("data:")) {
    const match = base64Str.match(/data:([^;]+);base64,/);
    if (match) actualContentType = match[1];
  }

  const sliceSize = 512;
  const byteCharacters = atob(base64Data);
  const byteArrays = [];

  for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
    const slice = byteCharacters.slice(offset, offset + sliceSize);
    const byteNumbers = new Array(slice.length);
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i);
    }
    byteArrays.push(new Uint8Array(byteNumbers));
  }

  const blob = new Blob(byteArrays, { type: actualContentType });
  return uploadFile(blob, path);
};

/**
 * Safely replaces a file: uploads the new file first, and only removes the old file
 * after the upload succeeds.
 * @param {string} oldUrlOrPath
 * @param {File|Blob} newFile
 * @param {string} newPath
 * @returns {Promise<string>} new URL
 */
export const replaceFile = async (oldUrlOrPath, newFile, newPath) => {
  const newUrl = await uploadFile(newFile, newPath);

  if (oldUrlOrPath && oldUrlOrPath !== newUrl) {
    deleteFile(oldUrlOrPath).catch((delErr) => {
      console.warn("Non-blocking cleanup failure on old file:", delErr?.message);
    });
  }

  return newUrl;
};

/**
 * Deletes a file given a Supabase public/signed URL or storage path.
 */
export const deleteFile = async (urlOrPath) => {
  if (!urlOrPath) return;

  let bucket;
  let objectPath;

  if (urlOrPath.includes("/storage/v1/object/")) {
    const match = urlOrPath.match(
      /\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/(.+?)(?:\?|$)/,
    );
    if (match) {
      bucket = match[1];
      objectPath = decodeURIComponent(match[2]);
    }
  } else if (!urlOrPath.startsWith("http")) {
    ({ bucket, objectPath } = splitStoragePath(urlOrPath));
  } else if (urlOrPath.includes("firebasestorage.googleapis.com")) {
    console.warn(
      "Skipping delete of legacy Firebase Storage URL:",
      urlOrPath.slice(0, 80),
    );
    return;
  }

  if (!bucket || !objectPath) return;

  const { error } = await supabase.storage.from(bucket).remove([objectPath]);
  if (error) {
    console.error("Supabase Storage Delete Error:", error);
    throw error;
  }
};

/**
 * Resolves any storage URL or path (Firebase legacy, Supabase relative, or Supabase public/signed).
 * Checks if a signed URL has expired and regenerates it if needed.
 * @param {string} urlOrPath
 * @returns {Promise<string>}
 */
export const resolveStorageUrl = async (urlOrPath) => {
  if (!urlOrPath || typeof urlOrPath !== "string") return "";

  const trimmed = urlOrPath.trim();
  if (trimmed.startsWith("data:")) return trimmed;

  // If it's a relative path e.g. "chat/123/file.pdf" or "profile-images/456/avatar.webp"
  if (!trimmed.startsWith("http")) {
    const { bucket, objectPath } = splitStoragePath(trimmed);
    if (!bucket || !objectPath) return trimmed;
    if (PRIVATE_BUCKETS.has(bucket)) {
      try {
        return await getSignedUrl(bucket, objectPath);
      } catch {
        return trimmed;
      }
    }
    return publicStorageUrl(bucket, objectPath);
  }

  // If it's a Supabase signed URL, check if token has expired
  if (trimmed.includes("/storage/v1/object/sign/")) {
    try {
      const tokenMatch = trimmed.match(/[?&]token=([^&#]+)/);
      if (tokenMatch) {
        const token = tokenMatch[1];
        const payloadBase64 = token.split(".")[1];
        if (payloadBase64) {
          const payload = JSON.parse(atob(payloadBase64));
          const nowEpoch = Math.floor(Date.now() / 1000);
          // If expired or expires in next 60 seconds, refresh
          if (payload.exp && payload.exp - nowEpoch < 60) {
            const pathMatch = trimmed.match(/\/storage\/v1\/object\/sign\/([^/]+)\/(.+?)(?:\?|$)/);
            if (pathMatch) {
              const b = pathMatch[1];
              const p = decodeURIComponent(pathMatch[2]);
              return await getSignedUrl(b, p);
            }
          }
        }
      }
    } catch {
      // If parsing fails, return original trimmed URL
    }
    return trimmed;
  }

  // If legacy Firebase URL
  if (trimmed.includes("firebasestorage.googleapis.com")) {
    const match = trimmed.match(/\/o\/([^?]+)/);
    if (match) {
      const decoded = decodeURIComponent(match[1]);
      const { bucket, objectPath } = splitStoragePath(decoded);
      if (bucket && objectPath) {
        if (PRIVATE_BUCKETS.has(bucket)) {
          try {
            return await getSignedUrl(bucket, objectPath);
          } catch {
            return trimmed;
          }
        }
        return publicStorageUrl(bucket, objectPath);
      }
    }
  }

  return trimmed;
};
