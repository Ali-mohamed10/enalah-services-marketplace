import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { ref, uploadString, getDownloadURL } from "firebase/storage";
import { getDb, getStorage } from "../firebase/config.js";

/**
 * Helper to convert Base64 string to a format that can be uploaded to Firebase Storage
 * and uploads it, returning the download URL.
 */
const uploadBase64ToStorage = async (base64Str, storagePath) => {
  if (!base64Str || !base64Str.startsWith("data:")) return null;

  try {
    const storageInstance = await getStorage();
    const fileRef = ref(storageInstance, storagePath);
    
    // uploadString supports 'data_url' format which matches browser dataURL/Base64!
    const snapshot = await uploadString(fileRef, base64Str, "data_url");
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return downloadUrl;
  } catch (error) {
    console.error(`Error uploading base64 to path ${storagePath}:`, error);
    return null;
  }
};

/**
 * Parses and returns the correct extension from a Base64 string.
 */
const getExtensionFromBase64 = (base64Str) => {
  if (!base64Str) return "webp";
  if (base64Str.startsWith("data:application/pdf")) return "pdf";
  if (base64Str.startsWith("data:image/png")) return "png";
  if (base64Str.startsWith("data:image/jpeg") || base64Str.startsWith("data:image/jpg")) return "jpg";
  if (base64Str.startsWith("data:image/gif")) return "gif";
  return "webp";
};

/**
 * Migrates all Base64 profile images in 'users' collection to Firebase Storage.
 */
export const migrateUserImages = async (onProgress) => {
  try {
    const dbInstance = await getDb();
    const usersRef = collection(dbInstance, "users");
    const snapshot = await getDocs(usersRef);
    
    let migratedCount = 0;
    let totalCount = snapshot.size;
    let currentIndex = 0;

    for (const userDoc of snapshot.docs) {
      currentIndex++;
      const userData = userDoc.data();
      const userId = userDoc.id;
      
      if (onProgress) {
        onProgress(`Users: processing ${currentIndex}/${totalCount}...`);
      }

      if (userData.profileImageBase64 && userData.profileImageBase64.startsWith("data:")) {
        const storagePath = `profile-images/${userId}/avatar.webp`;
        const downloadUrl = await uploadBase64ToStorage(userData.profileImageBase64, storagePath);
        
        if (downloadUrl) {
          const userRef = doc(dbInstance, "users", userId);
          await updateDoc(userRef, {
            profileImageUrl: downloadUrl,
            profileImageBase64: downloadUrl, // Overwrite with URL for compatibility
            updatedAt: new Date(),
          });
          migratedCount++;
        }
      }
    }
    return { success: true, migratedCount };
  } catch (error) {
    console.error("User images migration failed:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Migrates all Base64 cover and gallery images in 'services' collection to Firebase Storage.
 */
export const migrateServiceImages = async (onProgress) => {
  try {
    const dbInstance = await getDb();
    const servicesRef = collection(dbInstance, "services");
    const snapshot = await getDocs(servicesRef);
    
    let migratedCount = 0;
    let totalCount = snapshot.size;
    let currentIndex = 0;

    for (const serviceDoc of snapshot.docs) {
      currentIndex++;
      const serviceData = serviceDoc.data();
      const serviceId = serviceDoc.id;
      
      if (onProgress) {
        onProgress(`Services: processing ${currentIndex}/${totalCount}...`);
      }

      let updates = {};
      let hasUpdates = false;

      // 1. Cover Image
      if (serviceData.coverImageBase64 && serviceData.coverImageBase64.startsWith("data:")) {
        const path = `services/${serviceId}/cover.webp`;
        const url = await uploadBase64ToStorage(serviceData.coverImageBase64, path);
        if (url) {
          updates.coverImageUrl = url;
          updates.coverImageBase64 = url;
          hasUpdates = true;
        }
      }

      // 2. Gallery Images
      if (serviceData.galleryImagesBase64 && Array.isArray(serviceData.galleryImagesBase64)) {
        const newGalleryUrls = [];
        let galleryUpdated = false;

        for (let i = 0; i < serviceData.galleryImagesBase64.length; i++) {
          const item = serviceData.galleryImagesBase64[i];
          if (item && item.startsWith("data:")) {
            const path = `services/${serviceId}/gallery/img_${i}.webp`;
            const url = await uploadBase64ToStorage(item, path);
            if (url) {
              newGalleryUrls.push(url);
              galleryUpdated = true;
            } else {
              newGalleryUrls.push(item); // Keep old if upload failed
            }
          } else {
            newGalleryUrls.push(item); // Keep existing URL
          }
        }

        if (galleryUpdated) {
          updates.galleryImageUrls = newGalleryUrls;
          updates.galleryImagesBase64 = newGalleryUrls;
          hasUpdates = true;
        }
      }

      // 3. Verification Document (for buyers' services)
      if (serviceData.verificationDocumentBase64 && serviceData.verificationDocumentBase64.startsWith("data:")) {
        const path = `services/${serviceId}/verification.webp`;
        const url = await uploadBase64ToStorage(serviceData.verificationDocumentBase64, path);
        if (url) {
          updates.verificationDocumentUrl = url;
          updates.verificationDocumentBase64 = url;
          hasUpdates = true;
        }
      }

      if (hasUpdates) {
        const serviceRef = doc(dbInstance, "services", serviceId);
        await updateDoc(serviceRef, {
          ...updates,
          updatedAt: new Date(),
        });
        migratedCount++;
      }
    }
    return { success: true, migratedCount };
  } catch (error) {
    console.error("Services images migration failed:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Migrates all Base64 commercial register / identity verification documents to Firebase Storage.
 */
export const migrateIdentityVerificationDocuments = async (onProgress) => {
  try {
    const dbInstance = await getDb();
    const requestsRef = collection(dbInstance, "identityVerificationRequests");
    const snapshot = await getDocs(requestsRef);

    let migratedCount = 0;
    let totalCount = snapshot.size;
    let currentIndex = 0;

    for (const reqDoc of snapshot.docs) {
      currentIndex++;
      const reqData = reqDoc.data();
      const requestId = reqDoc.id;
      const userId = reqData.userId || requestId;

      if (onProgress) {
        onProgress(`Identity verifications: processing ${currentIndex}/${totalCount}...`);
      }

      let updates = {};
      let hasUpdates = false;

      // 1. Check main document verificationData.documentBase64
      const docBase64 = reqData.verificationData?.documentBase64;
      if (docBase64 && docBase64.startsWith("data:")) {
        const ext = getExtensionFromBase64(docBase64);
        const path = `verification/${userId}/doc_${Date.now()}.${ext}`;
        const url = await uploadBase64ToStorage(docBase64, path);
        if (url) {
          updates["verificationData.documentBase64"] = url;
          if (reqData.verificationData.documentUrl === docBase64 || !reqData.verificationData.documentUrl) {
            updates["verificationData.documentUrl"] = url;
          }
          hasUpdates = true;
        }
      }

      if (hasUpdates) {
        const reqRef = doc(dbInstance, "identityVerificationRequests", requestId);
        await updateDoc(reqRef, updates);
        migratedCount++;
      }

      // 2. Check "documents" subcollection (where full docs are stored for chunking compatibility)
      const docsSubRef = collection(dbInstance, "identityVerificationRequests", requestId, "documents");
      const docsSubSnap = await getDocs(docsSubRef);
      for (const subDoc of docsSubSnap.docs) {
        const subData = subDoc.data();
        if (subData.documentBase64 && subData.documentBase64.startsWith("data:")) {
          const ext = getExtensionFromBase64(subData.documentBase64);
          const path = `verification/${userId}/doc_sub_${Date.now()}.${ext}`;
          const url = await uploadBase64ToStorage(subData.documentBase64, path);
          if (url) {
            await updateDoc(doc(dbInstance, "identityVerificationRequests", requestId, "documents", subDoc.id), {
              documentBase64: url,
            });
          }
        }
      }
    }
    return { success: true, migratedCount };
  } catch (error) {
    console.error("Identity verification migration failed:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Migrates all Base64 and chunked files inside chat messages to Firebase Storage.
 */
export const migrateChatMessages = async (onProgress) => {
  try {
    const dbInstance = await getDb();
    const chatsRef = collection(dbInstance, "chats");
    const snapshot = await getDocs(chatsRef);

    let migratedCount = 0;
    let totalCount = snapshot.size;
    let currentIndex = 0;

    for (const chatDoc of snapshot.docs) {
      currentIndex++;
      const chatId = chatDoc.id;

      if (onProgress) {
        onProgress(`Chats: processing chat ${currentIndex}/${totalCount} (${chatId})...`);
      }

      const messagesRef = collection(dbInstance, "chats", chatId, "messages");
      const messagesSnap = await getDocs(messagesRef);

      for (const msgDoc of messagesSnap.docs) {
        const msgData = msgDoc.data();
        const msgId = msgDoc.id;

        let base64ToUpload = null;
        let ext = "webp";

        if (msgData.content && msgData.content.startsWith("data:")) {
          base64ToUpload = msgData.content;
          ext = getExtensionFromBase64(base64ToUpload);
        } else if (msgData.isChunked) {
          if (onProgress) {
            onProgress(`Chats: reassembling chunked message ${msgId}...`);
          }
          const chunksRef = collection(dbInstance, "chats", chatId, "messages", msgId, "chunks");
          const chunksSnap = await getDocs(chunksRef);
          if (!chunksSnap.empty) {
            const sortedChunks = chunksSnap.docs.sort((a, b) => parseInt(a.id) - parseInt(b.id));
            base64ToUpload = sortedChunks.map((c) => c.data().data).join("");
            ext = getExtensionFromBase64(base64ToUpload);
          }
        }

        if (base64ToUpload) {
          const path = `chat/${chatId}/file_${msgId}_${Date.now()}.${ext}`;
          const url = await uploadBase64ToStorage(base64ToUpload, path);
          if (url) {
            const msgRef = doc(dbInstance, "chats", chatId, "messages", msgId);
            await updateDoc(msgRef, {
              content: url,
              isChunked: false,
              chunkCount: 0,
            });
            migratedCount++;
          }
        }
      }
    }
    return { success: true, migratedCount };
  } catch (error) {
    console.error("Chat messages migration failed:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Runs full migration for all collections.
 */
export const runFullMigration = async (onProgress) => {
  if (onProgress) onProgress("Starting full migration...");

  const userResult = await migrateUserImages(onProgress);
  if (onProgress) onProgress(`User migration finished. Status: ${userResult.success ? "Success" : "Failed"}. Migrated ${userResult.migratedCount || 0} users.`);

  const serviceResult = await migrateServiceImages(onProgress);
  if (onProgress) onProgress(`Service migration finished. Status: ${serviceResult.success ? "Success" : "Failed"}. Migrated ${serviceResult.migratedCount || 0} services.`);

  const verificationResult = await migrateIdentityVerificationDocuments(onProgress);
  if (onProgress) onProgress(`Verification documents migration finished. Status: ${verificationResult.success ? "Success" : "Failed"}. Migrated ${verificationResult.migratedCount || 0} verifications.`);

  const chatResult = await migrateChatMessages(onProgress);
  if (onProgress) onProgress(`Chat messages migration finished. Status: ${chatResult.success ? "Success" : "Failed"}. Migrated ${chatResult.migratedCount || 0} chat files.`);

  return {
    users: userResult,
    services: serviceResult,
    verifications: verificationResult,
    chats: chatResult,
  };
};
