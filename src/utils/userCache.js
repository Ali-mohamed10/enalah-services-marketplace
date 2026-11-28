import { getUserPublicData, getServiceById } from "../services/firebaseService";

const userCache = new Map();
const serviceCache = new Map();
const TTL = 5 * 60 * 1000; // 5 minutes cache lifetime

/**
 * Fetch user public data with cache support.
 */
export const cachedGetUserPublicData = async (userId) => {
  if (!userId) return null;
  const now = Date.now();
  const cached = userCache.get(userId);
  
  if (cached && now - cached.timestamp < TTL) {
    return cached.data;
  }

  try {
    const data = await getUserPublicData(userId);
    userCache.set(userId, { data, timestamp: now });
    return data;
  } catch (error) {
    console.error(`Error fetching user public data for ${userId}:`, error);
    // If we have an expired cache, return it rather than failing
    if (cached) return cached.data;
    throw error;
  }
};

/**
 * Synchronous lookup for cached service from memory or sessionStorage.
 */
export const getCachedServiceSync = (serviceId) => {
  if (!serviceId || serviceId === "wallet_recharge") return null;
  const cached = serviceCache.get(serviceId);
  if (cached && Date.now() - cached.timestamp < TTL) {
    return cached.data;
  }
  try {
    if (typeof sessionStorage !== "undefined") {
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && key.startsWith("services_cache_")) {
          const parsed = JSON.parse(sessionStorage.getItem(key));
          if (parsed?.services && Array.isArray(parsed.services)) {
            const match = parsed.services.find((s) => s.id === serviceId);
            if (match) {
              serviceCache.set(serviceId, { data: match, timestamp: Date.now() });
              return match;
            }
          }
        }
      }
    }
  } catch {
    // Ignore storage parse errors
  }
  return null;
};

/**
 * Fetch service details by ID with cache support.
 */
export const cachedGetServiceById = async (serviceId) => {
  if (!serviceId || serviceId === "wallet_recharge") return null;
  const now = Date.now();
  const cached = serviceCache.get(serviceId);

  if (cached && now - cached.timestamp < TTL && cached.data?.viewsCount !== undefined) {
    return cached.data;
  }

  try {
    const data = await getServiceById(serviceId);
    serviceCache.set(serviceId, { data, timestamp: now });
    return data;
  } catch (error) {
    console.error(`Error fetching service details for ${serviceId}:`, error);
    if (cached) return cached.data;
    throw error;
  }
};

/**
 * Fetch multiple users' public data in parallel with deduplication.
 */
export const batchGetUsers = async (userIds) => {
  const uniqueIds = [...new Set(userIds.filter(Boolean))];
  const promises = uniqueIds.map(id => 
    cachedGetUserPublicData(id)
      .then(data => ({ id, data }))
      .catch(() => ({ id, data: null }))
  );
  
  const results = await Promise.all(promises);
  return results.reduce((acc, { id, data }) => {
    acc[id] = data;
    return acc;
  }, {});
};

/**
 * Fetch multiple services' details in parallel with deduplication.
 */
export const batchGetServices = async (serviceIds) => {
  const uniqueIds = [...new Set(serviceIds.filter(id => id && id !== "wallet_recharge"))];
  const promises = uniqueIds.map(id => 
    cachedGetServiceById(id)
      .then(data => ({ id, data }))
      .catch(() => ({ id, data: null }))
  );

  const results = await Promise.all(promises);
  return results.reduce((acc, { id, data }) => {
    acc[id] = data;
    return acc;
  }, {});
};

/**
 * Manually clear the cache.
 */
export const clearUserCache = () => userCache.clear();
export const clearServiceCache = () => serviceCache.clear();
export const clearAllCaches = () => {
  clearUserCache();
  clearServiceCache();
};
