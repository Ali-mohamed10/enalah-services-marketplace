import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabaseClient";
import { batchGetUsers, batchGetServices } from "../utils/userCache";

const PAGE_SIZE = 10;

const mapOrder = (row) => ({
  id: row.id,
  orderNumber: row.order_number,
  serviceId: row.service_id,
  serviceTitle: row.service_title,
  buyerId: row.buyer_id,
  sellerId: row.seller_id,
  amount: row.amount != null ? Number(row.amount) : 0,
  totalAmount: row.total_amount != null ? Number(row.total_amount) : 0,
  taxAmount: row.tax_amount != null ? Number(row.tax_amount) : 0,
  taxRate: row.tax_rate,
  description: row.description,
  type: row.type,
  status: row.status,
  paymentMethod: row.payment_method,
  chatId: row.chat_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  completedAt: row.completed_at,
});

/**
 * Admin orders list with enrichment + offset pagination (Supabase).
 */
export const useAdminOrders = (statusFilter) => {
  const filterKey = Array.isArray(statusFilter)
    ? statusFilter.join(",")
    : statusFilter;

  const [orders, setOrders] = useState(() => {
    try {
      const cachedStr = localStorage.getItem(`admin_orders_${filterKey}`);
      if (cachedStr) {
        const cached = JSON.parse(cachedStr);
        if (Date.now() - cached.timestamp < 5 * 60 * 1000) return cached.data;
      }
    } catch {
      /* ignore */
    }
    return [];
  });

  const [loading, setLoading] = useState(() => {
    try {
      const cachedStr = localStorage.getItem(`admin_orders_${filterKey}`);
      if (cachedStr) {
        const cached = JSON.parse(cachedStr);
        if (
          Date.now() - cached.timestamp < 5 * 60 * 1000 &&
          cached.data?.length > 0
        ) {
          return false;
        }
      }
    } catch {
      /* ignore */
    }
    return true;
  });

  const [loadingMore, setLoadingMore] = useState(false);
  const [pageOffset, setPageOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const fetchOrders = useCallback(
    async (isFirstPage = true, offset = 0) => {
      if (isFirstPage) setLoading(true);
      else setLoadingMore(true);

      try {
        let q = supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1);

        if (Array.isArray(statusFilter)) {
          q = q.in("status", statusFilter);
        } else if (statusFilter) {
          q = q.eq("status", statusFilter);
        }

        const { data, error } = await q;
        if (error) throw error;

        if (!data?.length) {
          if (isFirstPage) setOrders([]);
          setHasMore(false);
          return;
        }

        const rawOrders = data.map(mapOrder);

        const buyerIds = rawOrders.map((o) => o.buyerId).filter(Boolean);
        const sellerIds = rawOrders
          .map((o) => o.sellerId)
          .filter((id) => id && id !== "PLATFORM");
        const serviceIds = rawOrders
          .map((o) => o.serviceId)
          .filter((id) => id && id !== "wallet_recharge");

        const [buyersData, sellersData, servicesData] = await Promise.all([
          batchGetUsers(buyerIds),
          batchGetUsers(sellerIds),
          batchGetServices(serviceIds),
        ]);

        const enrichedOrders = rawOrders.map((order) => {
          if (order.buyerId) {
            order.buyerInfo = buyersData[order.buyerId] || null;
          }
          if (!order.sellerId) {
            order.sellerInfo = { fullName: "المنصة" };
          } else if (order.sellerId === "PLATFORM") {
            order.sellerInfo = { fullName: "المنصة" };
          } else {
            order.sellerInfo = sellersData[order.sellerId] || null;
          }
          if (order.serviceId && order.serviceId !== "wallet_recharge") {
            order.serviceInfo = servicesData[order.serviceId] || null;
          }
          return order;
        });

        setOrders((prev) =>
          isFirstPage ? enrichedOrders : [...prev, ...enrichedOrders],
        );

        if (isFirstPage) {
          try {
            const sanitized = enrichedOrders.map((o) => {
              const copy = { ...o };
              if (copy.serviceInfo?.coverImageBase64) {
                const { coverImageBase64: _, ...restService } = copy.serviceInfo;
                copy.serviceInfo = restService;
              }
              return copy;
            });
            localStorage.setItem(
              `admin_orders_${filterKey}`,
              JSON.stringify({ data: sanitized, timestamp: Date.now() }),
            );
          } catch (e) {
            console.warn("Could not cache admin orders", e);
          }
        }

        setPageOffset(offset + data.length);
        setHasMore(data.length === PAGE_SIZE);
      } catch (error) {
        console.error("Error fetching admin orders:", error);
      } finally {
        if (isFirstPage) setLoading(false);
        else setLoadingMore(false);
      }
    },
    [statusFilter, filterKey],
  );

  useEffect(() => {
    const cacheKey = `admin_orders_${filterKey}`;
    const cachedStr = localStorage.getItem(cacheKey);
    let loadedFromCache = false;

    if (cachedStr) {
      try {
        const cached = JSON.parse(cachedStr);
        if (
          Date.now() - cached.timestamp < 5 * 60 * 1000 &&
          cached.data?.length > 0
        ) {
          setOrders(cached.data);
          setLoading(false);
          loadedFromCache = true;
        }
      } catch {
        /* ignore */
      }
    }

    if (!loadedFromCache) {
      setOrders([]);
      setLoading(true);
    }
    setPageOffset(0);
    setHasMore(true);
    fetchOrders(true, 0);
  }, [fetchOrders, filterKey]);

  const loadMore = useCallback(() => {
    if (!hasMore || loadingMore) return;
    fetchOrders(false, pageOffset);
  }, [hasMore, loadingMore, fetchOrders, pageOffset]);

  return {
    orders,
    loading,
    loadingMore,
    hasMore,
    loadMore,
  };
};

export default useAdminOrders;
