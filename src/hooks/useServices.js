import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "../lib/supabaseClient";
import {
  sortServices,
  getRotationBucket,
  DEFAULT_ROTATION_INTERVAL_HOURS,
} from "../utils/serviceRotation";
import { batchGetUsers } from "../utils/userCache";

const servicesCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

const getInitialCachedData = (cacheKey) => {
  const memCached = servicesCache.get(cacheKey);
  if (memCached && Date.now() - memCached.timestamp < CACHE_TTL) {
    return memCached;
  }

  if (typeof window !== "undefined") {
    try {
      const stored = sessionStorage.getItem(`services_cache_${cacheKey}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (
          parsed &&
          Date.now() - parsed.timestamp < CACHE_TTL &&
          Array.isArray(parsed.services)
        ) {
          servicesCache.set(cacheKey, parsed);
          return parsed;
        }
      }
    } catch {
      /* ignore */
    }
  }

  return null;
};

const persistToStorage = (cacheKey, data) => {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      `services_cache_${cacheKey}`,
      JSON.stringify({
        services: (data.services || []).slice(0, 12),
        totalCount: data.totalCount || 0,
        timestamp: data.timestamp || Date.now(),
      }),
    );
  } catch {
    /* ignore */
  }
};

const HEAVY_FIELDS = [
  "coverImageBase64",
  "galleryImagesBase64",
  "verificationDocumentBase64",
];

const stripHeavyFields = (service) => {
  const stripped = { ...service };
  for (const field of HEAVY_FIELDS) {
    if (
      stripped[field] &&
      typeof stripped[field] === "string" &&
      stripped[field].startsWith("data:")
    ) {
      stripped[field] = stripped[field.replace("Base64", "Url")] || "";
    } else if (Array.isArray(stripped[field])) {
      stripped[field] = stripped[field].map((item) =>
        typeof item === "string" && item.startsWith("data:") ? "" : item,
      );
    }
  }
  return stripped;
};

/** Map Postgres service row → UI camelCase */
const mapService = (row) =>
  stripHeavyFields({
    id: row.id,
    userId: row.user_id,
    username: row.username,
    title: row.title,
    description: row.description,
    price: row.price,
    priceNumber: row.price_number != null ? Number(row.price_number) : null,
    deliveryTime: row.delivery_time,
    category: row.category,
    categories: row.categories || [],
    mainCategory: row.main_category,
    features: row.features || [],
    receive: row.receive || [],
    coverImageUrl: row.cover_image_url || "",
    coverImageBase64: "",
    galleryImageUrls: row.gallery_image_urls || [],
    galleryImagesBase64: [],
    verificationDocumentUrl: row.verification_document_url || "",
    status: row.status,
    viewsCount: Number(row.views_count || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });

async function fetchServicesQuery({
  isAdminMode,
  categoryId,
  categoryTitle,
  from = 0,
  to = 11,
}) {
  let q = supabase.from("services").select("*", { count: "exact" });

  if (isAdminMode) {
    q = q.order("created_at", { ascending: false }).range(from, to);
  } else if (categoryId === "all-services") {
    q = q.or("status.eq.published,status.is.null");
  } else if (categoryTitle) {
    q = q
      .or("status.eq.published,status.is.null")
      .or(
        `main_category.eq.${categoryTitle},categories.cs.{${categoryTitle}},category.eq.${categoryTitle}`,
      );
  }

  const { data, error, count } = await q;
  if (error) throw error;
  return { rows: (data || []).map(mapService), count: count ?? 0 };
}

/**
 * useServices — Supabase-backed listing with fair rotation for public views.
 */
export const useServices = (
  categoryId = "all-services",
  categoryTitle = null,
  isAdminMode = false,
  pageSize = 12,
  sortBy = "fair-rotation",
  intervalHours = DEFAULT_ROTATION_INTERVAL_HOURS,
) => {
  const rotationBucket = getRotationBucket(intervalHours);
  const rawCacheKey = `${categoryId}_${isAdminMode}`;
  const displayCacheKey = `${categoryId}_${isAdminMode}_${pageSize}_${sortBy}_${rotationBucket}`;

  const [services, setServices] = useState(() => {
    const cached = getInitialCachedData(displayCacheKey);
    return cached?.services || [];
  });

  const [loading, setLoading] = useState(() => {
    const cached = getInitialCachedData(displayCacheKey);
    return !cached || cached.services.length === 0;
  });

  const [loadingMore, setLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(() => {
    const cached = servicesCache.get(displayCacheKey);
    return cached?.currentPage || 1;
  });

  const [pageOffset, setPageOffset] = useState(() => {
    const cached = servicesCache.get(displayCacheKey);
    return cached?.pageOffset || 0;
  });

  const [hasMore, setHasMore] = useState(() => {
    const cached = servicesCache.get(displayCacheKey);
    return cached ? cached.hasMore : true;
  });

  const [totalCount, setTotalCount] = useState(() => {
    const cached = getInitialCachedData(displayCacheKey);
    return cached?.totalCount || 0;
  });

  const [ownersMap, setOwnersMap] = useState({});

  const activeCacheKeyRef = useRef(displayCacheKey);
  useEffect(() => {
    activeCacheKeyRef.current = displayCacheKey;
  }, [displayCacheKey]);

  const fetchInitial = useCallback(async () => {
    const isCurrent = () => activeCacheKeyRef.current === displayCacheKey;

    const cached = servicesCache.get(displayCacheKey);
    if (
      !cached ||
      Date.now() - cached.timestamp >= CACHE_TTL ||
      cached.services.length === 0
    ) {
      setLoading(true);
    }

    try {
      if (isAdminMode) {
        const { rows, count } = await fetchServicesQuery({
          isAdminMode: true,
          categoryId,
          categoryTitle,
          from: 0,
          to: pageSize - 1,
        });
        if (!isCurrent()) return;

        const currentHasMore = rows.length === pageSize;
        setServices(rows);
        setPageOffset(rows.length);
        setHasMore(currentHasMore);
        setTotalCount(count);
        setCurrentPage(1);
        setLoading(false);

        const cacheEntry = {
          services: rows,
          pageOffset: rows.length,
          hasMore: currentHasMore,
          totalCount: count,
          currentPage: 1,
          timestamp: Date.now(),
        };
        servicesCache.set(displayCacheKey, cacheEntry);
        persistToStorage(displayCacheKey, cacheEntry);
        return;
      }

      let rawPool = servicesCache.get(`raw_pool_${rawCacheKey}`)?.data;
      if (
        !rawPool ||
        Date.now() - servicesCache.get(`raw_pool_${rawCacheKey}`).timestamp >=
          CACHE_TTL
      ) {
        const { rows } = await fetchServicesQuery({
          isAdminMode: false,
          categoryId,
          categoryTitle,
        });
        if (!isCurrent()) return;

        rawPool = rows.filter((s) => !s.status || s.status === "published");
        servicesCache.set(`raw_pool_${rawCacheKey}`, {
          data: rawPool,
          timestamp: Date.now(),
        });
      }

      const userIds = [
        ...new Set(rawPool.map((s) => s.userId).filter(Boolean)),
      ];
      const fetchedOwners = await batchGetUsers(userIds);
      if (isCurrent()) {
        setOwnersMap((prev) => ({ ...prev, ...fetchedOwners }));
      }

      const sortedPool = sortServices(
        rawPool,
        sortBy,
        intervalHours,
        fetchedOwners,
        pageSize,
      );
      const firstPage = sortedPool.slice(0, pageSize);
      const hasMoreItems = sortedPool.length > pageSize;

      if (!isCurrent()) return;

      setServices(firstPage);
      setHasMore(hasMoreItems);
      setTotalCount(sortedPool.length);
      setCurrentPage(1);
      setLoading(false);

      const cacheEntry = {
        services: firstPage,
        hasMore: hasMoreItems,
        totalCount: sortedPool.length,
        currentPage: 1,
        timestamp: Date.now(),
      };
      servicesCache.set(displayCacheKey, cacheEntry);
      persistToStorage(displayCacheKey, cacheEntry);
    } catch (error) {
      console.error("Error fetching services initially:", error);
      if (isCurrent()) setLoading(false);
    }
  }, [
    displayCacheKey,
    rawCacheKey,
    pageSize,
    isAdminMode,
    sortBy,
    intervalHours,
    categoryId,
    categoryTitle,
  ]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    const isCurrent = () => activeCacheKeyRef.current === displayCacheKey;
    setLoadingMore(true);

    try {
      if (isAdminMode) {
        const from = pageOffset;
        const to = pageOffset + pageSize - 1;
        const { rows } = await fetchServicesQuery({
          isAdminMode: true,
          categoryId,
          categoryTitle,
          from,
          to,
        });
        if (!isCurrent()) return;

        if (!rows.length) {
          setHasMore(false);
          setLoadingMore(false);
          return;
        }

        const currentHasMore = rows.length === pageSize;
        setServices((prev) => {
          const combined = [...prev, ...rows];
          const unique = Array.from(
            new Map(combined.map((item) => [item.id, item])).values(),
          );
          servicesCache.set(displayCacheKey, {
            services: unique,
            pageOffset: from + rows.length,
            hasMore: currentHasMore,
            totalCount,
            currentPage: currentPage + 1,
            timestamp: Date.now(),
          });
          return unique;
        });
        setPageOffset(from + rows.length);
        setHasMore(currentHasMore);
        setCurrentPage((p) => p + 1);
        setLoadingMore(false);
        return;
      }

      const rawPool = servicesCache.get(`raw_pool_${rawCacheKey}`)?.data || [];
      const sortedPool = sortServices(
        rawPool,
        sortBy,
        intervalHours,
        ownersMap,
        pageSize,
      );
      const nextPage = currentPage + 1;
      const nextSlice = sortedPool.slice(0, nextPage * pageSize);
      const hasMoreItems = sortedPool.length > nextSlice.length;

      if (!isCurrent()) return;

      setServices(nextSlice);
      setHasMore(hasMoreItems);
      setCurrentPage(nextPage);
      setLoadingMore(false);

      servicesCache.set(displayCacheKey, {
        services: nextSlice,
        hasMore: hasMoreItems,
        totalCount: sortedPool.length,
        currentPage: nextPage,
        timestamp: Date.now(),
      });
    } catch (error) {
      console.error("Error loading more services:", error);
      if (isCurrent()) setLoadingMore(false);
    }
  }, [
    displayCacheKey,
    rawCacheKey,
    pageSize,
    pageOffset,
    hasMore,
    loadingMore,
    totalCount,
    isAdminMode,
    sortBy,
    intervalHours,
    currentPage,
    ownersMap,
    categoryId,
    categoryTitle,
  ]);

  useEffect(() => {
    const cached = servicesCache.get(displayCacheKey);
    if (
      cached &&
      Date.now() - cached.timestamp < CACHE_TTL &&
      cached.services.length > 0
    ) {
      setServices(cached.services);
      setPageOffset(cached.pageOffset || 0);
      setHasMore(cached.hasMore);
      setTotalCount(cached.totalCount);
      setCurrentPage(cached.currentPage || 1);
      setLoading(false);
    } else {
      setServices([]);
      setPageOffset(0);
      setHasMore(true);
      setTotalCount(0);
      setCurrentPage(1);
      setLoading(true);
    }

    fetchInitial();
  }, [displayCacheKey, fetchInitial]);

  const mutateServices = useCallback(
    (updater) => {
      setServices((prev) => {
        const nextServices =
          typeof updater === "function" ? updater(prev) : updater;
        const cached = servicesCache.get(displayCacheKey);
        if (cached) {
          servicesCache.set(displayCacheKey, {
            ...cached,
            services: nextServices,
            timestamp: Date.now(),
          });
        }
        return nextServices;
      });
    },
    [displayCacheKey],
  );

  return {
    services,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    ownersMap,
    loadMore,
    mutateServices,
    refetch: fetchInitial,
  };
};

export default useServices;
