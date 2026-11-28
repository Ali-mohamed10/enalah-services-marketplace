/**
 * Marketplace data service — Supabase implementation.
 * Keeps the same named exports as the former Firestore firebaseService.
 */
import { supabase } from "../lib/supabaseClient";
import { profileFromDb } from "./profileMapper";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const nowIso = () => new Date().toISOString();

const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `id_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

/** snake_case → camelCase for a single key */
const toCamelKey = (key) =>
  String(key).replace(/_([a-z])/g, (_, c) => c.toUpperCase());

/** camelCase → snake_case for a single key */
const toSnakeKey = (key) =>
  String(key).replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/**
 * Thin generic mapper: Postgres row → camelCase object for the UI.
 * Arrays and nested plain objects are mapped recursively; Dates left as-is.
 */
export function fromDb(row) {
  if (row == null || typeof row !== "object") return row;
  if (Array.isArray(row)) return row.map(fromDb);
  if (row instanceof Date) return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (k.startsWith("_")) continue;
    out[toCamelKey(k)] =
      v != null && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date)
        ? fromDb(v)
        : Array.isArray(v)
          ? v.map((item) =>
              item != null && typeof item === "object" ? fromDb(item) : item,
            )
          : v;
  }
  return out;
}

/**
 * Thin generic mapper: camelCase patch → snake_case columns for writes.
 * Skips undefined. Does not recurse into arrays (JSONB / TEXT[] pass through).
 */
export function toDb(data) {
  if (data == null || typeof data !== "object") return data;
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined || k === "id" || k.startsWith("_")) continue;
    out[toSnakeKey(k)] = v;
  }
  return out;
}

/** Pack extra fields that have no dedicated column into notifications.link */
const packMeta = (obj) => JSON.stringify(obj || {});
const unpackMeta = (str) => {
  if (!str || typeof str !== "string") return {};
  try {
    const parsed = JSON.parse(str);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const throwIfError = (error, label) => {
  if (error) {
    console.error(label, error);
    throw error;
  }
};

/**
 * Realtime helper: initial fetch + postgres_changes; returns unsubscribe.
 */
function subscribeQuery({
  channelName,
  table,
  filter,
  fetchRows,
  onData,
  onError,
}) {
  let disposed = false;

  const runFetch = async () => {
    try {
      const rows = await fetchRows();
      if (!disposed) onData(rows);
    } catch (err) {
      console.error(`subscribeQuery(${table})`, err);
      if (onError) onError(err);
    }
  };

  const channelConfig = {
    event: "*",
    schema: "public",
    table,
  };
  if (filter) channelConfig.filter = filter;

  const uniqueName = channelName
    ? `${channelName}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    : `${table}-${filter || "all"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const channel = supabase
    .channel(uniqueName)
    .on("postgres_changes", channelConfig, () => {
      runFetch();
    })
    .subscribe();

  runFetch();

  return () => {
    disposed = true;
    supabase.removeChannel(channel);
  };
}

async function generateOrderNumberLocal() {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const prefix = `${year}${month}${day}`;

  const { data, error } = await supabase
    .from("orders")
    .select("order_number")
    .gte("order_number", prefix)
    .lte("order_number", `${prefix}\uffff`)
    .order("order_number", { ascending: false })
    .limit(1);

  if (error) console.warn("generateOrderNumberLocal:", error);

  let nextSequence = 1;
  const last = data?.[0]?.order_number;
  if (last && String(last).startsWith(prefix)) {
    const lastSequence = parseInt(String(last).slice(6), 10);
    if (!Number.isNaN(lastSequence)) nextSequence = lastSequence + 1;
  }
  return `${prefix}${String(nextSequence).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Domain mappers (UI camelCase)
// ---------------------------------------------------------------------------

function orderFromDb(row) {
  if (!row) return null;
  const o = fromDb(row);
  // Alias common UI names already covered by fromDb; ensure numbers
  o.amount = Number(o.amount ?? 0);
  o.totalAmount = Number(o.totalAmount ?? o.amount ?? 0);
  o.taxAmount = Number(o.taxAmount ?? 0);
  o.deferredAmount =
    o.deferredAmount != null ? Number(o.deferredAmount) : null;
  return o;
}

function serviceFromDb(row) {
  if (!row) return null;
  const s = fromDb(row);
  // Backward-compat aliases used across the UI
  s.coverImageBase64 = s.coverImageUrl || "";
  s.galleryImageBase64 = s.galleryImageUrls || [];
  s.viewsCount = Number(row.views_count ?? s.viewsCount ?? 0);
  return s;
}

function chatFromDb(row) {
  if (!row) return null;
  return fromDb(row);
}

function messageFromDb(row) {
  if (!row) return null;
  return fromDb(row);
}

function notificationFromDb(row) {
  if (!row) return null;
  const n = fromDb(row);
  const meta = unpackMeta(row.link);
  return {
    ...n,
    ...meta,
    // Prefer explicit columns over meta when both exist
    userId: n.userId,
    orderId: n.orderId || meta.orderId,
    withdrawId: n.withdrawId || meta.withdrawId,
    serviceId: n.serviceId || meta.serviceId,
    viewerId: n.viewerId || meta.viewerId,
  };
}

function reviewFromDb(row) {
  if (!row) return null;
  return fromDb(row);
}

function withdrawFromDb(row) {
  if (!row) return null;
  return fromDb(row);
}

function ledgerFromDb(row) {
  if (!row) return null;
  return fromDb(row);
}

function discountFromDb(row) {
  if (!row) return null;
  const d = fromDb(row);
  // UI historically used `percentage`
  d.percentage = Number(
    d.percentOff ?? row.metadata?.percentage ?? d.percentage ?? 0,
  );
  return d;
}

function problemReportFromDb(row) {
  if (!row) return null;
  return fromDb(row);
}

function serviceToDb(patch) {
  const map = {
    userId: "user_id",
    username: "username",
    title: "title",
    description: "description",
    price: "price",
    priceNumber: "price_number",
    deliveryTime: "delivery_time",
    category: "category",
    categories: "categories",
    mainCategory: "main_category",
    features: "features",
    receive: "receive",
    coverImageUrl: "cover_image_url",
    coverImageBase64: "cover_image_url",
    galleryImageUrls: "gallery_image_urls",
    galleryImageBase64: "gallery_image_urls",
    verificationDocumentUrl: "verification_document_url",
    status: "status",
    viewsCount: "views_count",
    views_count: "views_count",
  };
  const out = {};
  for (const [k, v] of Object.entries(patch || {})) {
    if (v === undefined) continue;
    if (map[k]) out[map[k]] = v;
    else if (k.includes("_")) out[k] = v;
  }
  out.updated_at = nowIso();
  return out;
}

function orderToDb(patch) {
  const map = {
    orderNumber: "order_number",
    serviceId: "service_id",
    serviceTitle: "service_title",
    buyerId: "buyer_id",
    sellerId: "seller_id",
    amount: "amount",
    taxAmount: "tax_amount",
    taxRate: "tax_rate",
    totalAmount: "total_amount",
    description: "description",
    type: "type",
    status: "status",
    paymentMethod: "payment_method",
    paymentType: "payment_type",
    deferredAmount: "deferred_amount",
    deferredPaymentStatus: "deferred_payment_status",
    chatId: "chat_id",
    sellerAmount: "seller_amount",
    platformFee: "platform_fee",
    successfulPurchaseCounted: "successful_purchase_counted",
    walletCredited: "wallet_credited",
    paymentReference: "payment_reference",
    completedAt: "completed_at",
  };
  const out = {};
  for (const [k, v] of Object.entries(patch || {})) {
    if (v === undefined) continue;
    if (map[k]) out[map[k]] = v;
  }
  out.updated_at = nowIso();
  return out;
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

const fetchOrder = async (orderId) => {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();
    throwIfError(error, "Error fetching order:");
    return orderFromDb(data);
  } catch (e) {
    throw (console.error("Error fetching order:", e), e);
  }
};

const updateOrder = async (orderId, patch) => {
  try {
    const { error } = await supabase
      .from("orders")
      .update(orderToDb(patch))
      .eq("id", orderId);
    throwIfError(error, "Error updating order:");
  } catch (e) {
    throw (console.error("Error updating order:", e), e);
  }
};

const updateOrderStatus = async (orderId, status, extra = {}) => {
  try {
    const patch = { status, ...extra };
    if (status === "completed") patch.completedAt = nowIso();
    await updateOrder(orderId, patch);
  } catch (e) {
    throw (console.error("Error updating order status:", e), e);
  }
};

const subscribeToOrders = (userId, role, callback) => {
  const column = role === "seller" ? "seller_id" : "buyer_id";
  return subscribeQuery({
    channelName: `orders-${column}-${userId}`,
    table: "orders",
    filter: `${column}=eq.${userId}`,
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq(column, userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(orderFromDb);
    },
    onData: callback,
  });
};

const subscribeToSellerIncomingOrders = (sellerId, callback) =>
  subscribeQuery({
    channelName: `seller-incoming-${sellerId}`,
    table: "orders",
    filter: `seller_id=eq.${sellerId}`,
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("seller_id", sellerId)
        .eq("status", "in_progress")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return Promise.all(
        (data || []).map(async (row) => {
          const order = orderFromDb(row);
          try {
            order.buyerInfo = await getUserPublicData(order.buyerId);
          } catch {
            order.buyerInfo = null;
          }
          try {
            order.serviceInfo = await getServiceById(order.serviceId);
          } catch {
            order.serviceInfo = null;
          }
          return order;
        }),
      );
    },
    onData: callback,
  });

const subscribeToIncomingOrdersCount = (sellerId, callback) => {
  if (!sellerId) {
    callback(0);
    return () => {};
  }
  try {
    return subscribeQuery({
      channelName: `incoming-count-${sellerId}`,
      table: "orders",
      filter: `seller_id=eq.${sellerId}`,
      fetchRows: async () => {
        const { count, error } = await supabase
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("seller_id", sellerId)
          .eq("status", "in_progress");
        if (error) throw error;
        return count ?? 0;
      },
      onData: callback,
      onError: () => callback(0),
    });
  } catch (e) {
    console.error("Error subscribing to incoming orders count:", e);
    callback(0);
    return () => {};
  }
};

const subscribeToBuyerOrdersCount = (buyerId, callback) => {
  if (!buyerId) {
    callback(0);
    return () => {};
  }
  try {
    return subscribeQuery({
      channelName: `buyer-orders-count-${buyerId}`,
      table: "orders",
      filter: `buyer_id=eq.${buyerId}`,
      fetchRows: async () => {
        const { count, error } = await supabase
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("buyer_id", buyerId)
          .eq("status", "in_progress");
        if (error) throw error;
        return count ?? 0;
      },
      onData: callback,
      onError: () => callback(0),
    });
  } catch (e) {
    console.error("Error subscribing to buyer orders count:", e);
    callback(0);
    return () => {};
  }
};

const getOrderByChatId = async (chatId) => {
  try {
    const { data: chat, error: chatErr } = await supabase
      .from("chats")
      .select("order_id")
      .eq("id", chatId)
      .maybeSingle();
    if (chatErr) throw chatErr;
    if (chat?.order_id) return await fetchOrder(chat.order_id);

    const { data: orders, error } = await supabase
      .from("orders")
      .select("*")
      .eq("chat_id", chatId)
      .limit(1);
    if (error) throw error;
    return orders?.[0] ? orderFromDb(orders[0]) : null;
  } catch (e) {
    console.error("Error fetching order by chat ID:", e);
    return null;
  }
};

// ---------------------------------------------------------------------------
// Chats & messages
// ---------------------------------------------------------------------------

const createChat = async (orderLike) => {
  try {
    const chatId = newId();
    const message = "Payment confirmed. The order has started.";
    const { error } = await supabase.from("chats").insert({
      id: chatId,
      order_id: orderLike.id || orderLike.orderId,
      service_id: orderLike.serviceId,
      buyer_id: orderLike.buyerId,
      seller_id: orderLike.sellerId,
      participants: [orderLike.buyerId, orderLike.sellerId],
      last_message: message,
      created_at: nowIso(),
      updated_at: nowIso(),
      last_updated: nowIso(),
    });
    throwIfError(error, "Error creating chat:");

    await supabase.from("messages").insert({
      id: newId(),
      chat_id: chatId,
      sender_id: "system",
      text: message,
      type: "system",
      created_at: nowIso(),
    });

    return chatId;
  } catch (e) {
    throw (console.error("Error creating chat:", e), e);
  }
};

const createOrderChat = async (order) => {
  try {
    if (order.chatId) {
      const { data } = await supabase
        .from("chats")
        .select("id")
        .eq("id", order.chatId)
        .maybeSingle();
      if (data) return order.chatId;
    }

    let serviceTitle = order.serviceTitle || "خدمة";
    if (order.serviceId && !order.serviceTitle) {
      try {
        const svc = await getServiceById(order.serviceId);
        if (svc) serviceTitle = svc.title;
      } catch (err) {
        console.warn("Could not fetch service details:", err);
      }
    }

    const chatId = newId();
    const lastMessage = "تم تأكيد الدفع. بدأ الطلب الآن.";
    const { error } = await supabase.from("chats").insert({
      id: chatId,
      order_id: order.id,
      service_id: order.serviceId,
      service_title: serviceTitle,
      buyer_id: order.buyerId,
      seller_id: order.sellerId,
      participants: [order.buyerId, order.sellerId],
      amount: order.amount,
      last_message: lastMessage,
      last_message_ar: lastMessage,
      last_message_en: "Payment confirmed. The order has started.",
      created_at: nowIso(),
      updated_at: nowIso(),
      last_updated: nowIso(),
    });
    throwIfError(error, "Error creating order chat:");

    await sendSystemMessage(chatId, "تم تأكيد الدفع. بدأ الطلب الآن. 🎉");
    await updateOrder(order.id, { chatId, status: "in_progress" });
    return chatId;
  } catch (e) {
    throw (console.error("Error creating order chat:", e), e);
  }
};

const sendSystemMessage = async (chatId, text) => {
  try {
    const { error: msgErr } = await supabase.from("messages").insert({
      id: newId(),
      chat_id: chatId,
      sender_id: "system",
      text,
      type: "system",
      created_at: nowIso(),
    });
    throwIfError(msgErr, "Error sending system message:");

    const { error } = await supabase
      .from("chats")
      .update({
        last_message: text,
        updated_at: nowIso(),
        last_updated: nowIso(),
      })
      .eq("id", chatId);
    throwIfError(error, "Error updating chat last message:");
  } catch (e) {
    throw (console.error("Error sending system message:", e), e);
  }
};

const sendMessage = async (chatId, senderId, text) => {
  try {
    const { error: msgErr } = await supabase.from("messages").insert({
      id: newId(),
      chat_id: chatId,
      sender_id: senderId,
      text,
      type: "text",
      created_at: nowIso(),
    });
    throwIfError(msgErr, "Error sending message:");

    const { error } = await supabase
      .from("chats")
      .update({
        last_message: text,
        last_message_sender_id: senderId,
        updated_at: nowIso(),
        last_updated: nowIso(),
      })
      .eq("id", chatId);
    throwIfError(error, "Error updating chat:");
  } catch (e) {
    throw (console.error("Error sending message:", e), e);
  }
};

const subscribeToMessages = (chatId, callback) =>
  subscribeQuery({
    channelName: `messages-${chatId}`,
    table: "messages",
    filter: `chat_id=eq.${chatId}`,
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("chat_id", chatId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []).map(messageFromDb);
    },
    onData: callback,
  });

const getChatById = async (chatId) => {
  try {
    const { data, error } = await supabase
      .from("chats")
      .select("*")
      .eq("id", chatId)
      .maybeSingle();
    throwIfError(error, "Error fetching chat:");
    return chatFromDb(data);
  } catch (e) {
    throw (console.error("Error fetching chat:", e), e);
  }
};

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

const getServiceById = async (serviceId) => {
  if (!serviceId) return null;
  try {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("id", serviceId)
      .maybeSingle();
    if (error) throw error;
    return serviceFromDb(data);
  } catch (err) {
    console.warn("Error in getServiceById:", err);
    return null;
  }
};

const updateServiceData = async (serviceId, patch) => {
  try {
    const { error } = await supabase
      .from("services")
      .update(serviceToDb(patch))
      .eq("id", serviceId);
    throwIfError(error, "Error updating service:");
  } catch (e) {
    throw (console.error("Error updating service:", e), e);
  }
};

const deleteService = async (serviceId) => {
  try {
    const { error } = await supabase
      .from("services")
      .delete()
      .eq("id", serviceId);
    throwIfError(error, "Error deleting service:");
  } catch (e) {
    throw (console.error("Error deleting service:", e), e);
  }
};

// ---------------------------------------------------------------------------
// Profiles / users
// ---------------------------------------------------------------------------

const getUserPublicData = async (userId) => {
  if (!userId) return null;
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, full_name, username, profile_image_url, job_title, user_type, entity_type, role, wallet_balance, seller_stats, created_at, last_seen",
      )
      .eq("id", userId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const p = profileFromDb(data);
    return {
      id: p.id,
      fullName: p.fullName,
      username: p.username,
      profileImageUrl: p.profileImageUrl || "",
      profileImageBase64: p.profileImageUrl || "",
      jobTitle: p.jobTitle,
      userType: p.userType,
      accountType: p.entityType || p.userType,
      role: p.role,
      balance: p.walletBalance || 0,
      sellerStats: p.sellerStats,
      createdAt: p.createdAt,
      lastSeen: p.lastSeen,
      last_seen: p.last_seen,
    };
  } catch {
    return null;
  }
};

const getUserFullData = async (userId) => {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    throwIfError(error, "Error fetching full user data:");
    return profileFromDb(data);
  } catch (e) {
    throw (console.error("Error fetching full user data:", e), e);
  }
};

// ---------------------------------------------------------------------------
// Favorites
// ---------------------------------------------------------------------------

const toggleFavoriteService = async (userId, serviceId, currentlyFavorite) => {
  try {
    if (currentlyFavorite) {
      await supabase
        .from("favorites")
        .delete()
        .eq("user_id", userId)
        .eq("service_id", serviceId);

      const { data: profile } = await supabase
        .from("profiles")
        .select("favorites")
        .eq("id", userId)
        .maybeSingle();
      const next = (profile?.favorites || []).filter((id) => id !== serviceId);
      await supabase.from("profiles").update({ favorites: next }).eq("id", userId);
      return false;
    }

    await supabase.from("favorites").upsert({
      user_id: userId,
      service_id: serviceId,
      created_at: nowIso(),
    });

    const { data: profile } = await supabase
      .from("profiles")
      .select("favorites")
      .eq("id", userId)
      .maybeSingle();
    const prev = profile?.favorites || [];
    if (!prev.includes(serviceId)) {
      await supabase
        .from("profiles")
        .update({ favorites: [...prev, serviceId] })
        .eq("id", userId);
    }
    return true;
  } catch (e) {
    throw (console.error("Error toggling favorite:", e), e);
  }
};

const checkIsFavorite = async (userId, serviceId) => {
  try {
    const { data, error } = await supabase
      .from("favorites")
      .select("service_id")
      .eq("user_id", userId)
      .eq("service_id", serviceId)
      .maybeSingle();
    if (error) throw error;
    if (data) return true;

    const { data: profile } = await supabase
      .from("profiles")
      .select("favorites")
      .eq("id", userId)
      .maybeSingle();
    return (profile?.favorites || []).includes(serviceId);
  } catch (e) {
    console.error("Error checking favorite:", e);
    return false;
  }
};

const getUserFavorites = async (userId) => {
  try {
    const { data: favRows, error } = await supabase
      .from("favorites")
      .select("service_id")
      .eq("user_id", userId);
    if (error) throw error;

    let serviceIds = (favRows || []).map((r) => r.service_id);
    if (serviceIds.length === 0) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("favorites")
        .eq("id", userId)
        .maybeSingle();
      serviceIds = profile?.favorites || [];
    }
    if (serviceIds.length === 0) return [];

    const { data: services, error: svcErr } = await supabase
      .from("services")
      .select("*")
      .in("id", serviceIds);
    if (svcErr) throw svcErr;

    return (services || [])
      .map(serviceFromDb)
      .filter((s) => s && (!s.status || s.status === "published"));
  } catch (e) {
    console.error("Error getting user favorites:", e);
    return [];
  }
};

// ---------------------------------------------------------------------------
// Completions / wallet credit (RPC)
// ---------------------------------------------------------------------------

const creditSellerBalance = async (order, chatId = null) => {
  try {
    const orderId = order.id || order.orderId;
    const { error } = await supabase.rpc("complete_order_and_credit_seller", {
      p_order_id: orderId,
    });
    throwIfError(error, "Error crediting seller balance:");

    if (chatId) {
      await sendSystemMessage(
        chatId,
        "✅ تم تأكيد استلام الخدمة. تم تحويل المبلغ للبائع.",
      );
    }
  } catch (err) {
    console.error("Error crediting seller balance:", err);
    throw err;
  }
};

const markOrderAsCompleted = async (orderId, chatId = null) => {
  try {
    const order = await fetchOrder(orderId);
    if (!order) throw new Error("Order not found");
    if (order.status === "completed")
      throw new Error("Order is already completed");
    await creditSellerBalance(order, chatId);
    return { success: true };
  } catch (e) {
    throw (console.error("Error marking order as completed:", e), e);
  }
};

const getUserTransactions = async (userId, role = "all") => {
  try {
    if (role === "seller") {
      const { data, error } = await supabase
        .from("ledger_transactions")
        .select("*")
        .eq("seller_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(ledgerFromDb);
    }
    if (role === "buyer") {
      const { data, error } = await supabase
        .from("ledger_transactions")
        .select("*")
        .eq("buyer_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(ledgerFromDb);
    }

    const [sellerRes, buyerRes] = await Promise.all([
      supabase
        .from("ledger_transactions")
        .select("*")
        .eq("seller_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("ledger_transactions")
        .select("*")
        .eq("buyer_id", userId)
        .order("created_at", { ascending: false }),
    ]);
    if (sellerRes.error) throw sellerRes.error;
    if (buyerRes.error) throw buyerRes.error;

    const sellerRows = (sellerRes.data || []).map((r) => ({
      ...ledgerFromDb(r),
      role: "seller",
    }));
    const buyerRows = (buyerRes.data || []).map((r) => ({
      ...ledgerFromDb(r),
      role: "buyer",
    }));
    return [...sellerRows, ...buyerRows].sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime();
      const tb = new Date(b.createdAt || 0).getTime();
      return tb - ta;
    });
  } catch (e) {
    console.error("Error fetching user transactions:", e);
    return [];
  }
};

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

const createNotification = async (userId, payload) => {
  try {
    const {
      type,
      title,
      message,
      serviceId,
      orderId,
      withdrawId,
      viewerId,
      link,
      ...rest
    } = payload || {};
    const { error } = await supabase.from("notifications").insert({
      id: newId(),
      user_id: userId,
      role: "user",
      type: type || null,
      title: title || null,
      message: message || null,
      read: false,
      service_id: serviceId || null,
      order_id: orderId || null,
      withdraw_id: withdrawId || null,
      viewer_id: viewerId || null,
      link: link || (Object.keys(rest).length ? packMeta(rest) : null),
      created_at: nowIso(),
    });
    throwIfError(error, "Error creating notification:");
  } catch (e) {
    throw (console.error("Error creating notification:", e), e);
  }
};

const subscribeToNotifications = (userId, callback) =>
  subscribeQuery({
    channelName: `notifications-${userId}`,
    table: "notifications",
    filter: `user_id=eq.${userId}`,
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(notificationFromDb);
    },
    onData: callback,
  });

const createAdminCancelNotification = async (
  orderId,
  buyerId,
  sellerId,
  amount,
) => {
  try {
    const { data: admins, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "admin");
    if (error) throw error;
    if (!admins?.length) return;

    const rows = admins.map((admin) => ({
      id: newId(),
      user_id: admin.id,
      role: "admin",
      type: "order_cancel_requested",
      order_id: orderId,
      message:
        "قام أحد الأطراف بإلغاء الطلب — الرجاء مراجعة المحادثة واتخاذ القرار.",
      read: false,
      link: packMeta({ buyerId, sellerId, amount, status: "pending" }),
      created_at: nowIso(),
    }));
    await supabase.from("notifications").insert(rows);
  } catch (e) {
    console.error("Error creating admin cancel notification:", e);
  }
};

const cancelOrderBySeller = async (orderId, chatId = null) => {
  try {
    const order = await fetchOrder(orderId);
    if (!order) throw new Error("Order not found");
    if (order.status === "cancelled" || order.status === "cancelled_by_admin") {
      throw new Error("Order is already cancelled");
    }

    const amount = parseFloat(order.amount);
    const buyerId = order.buyerId;

    const { data: buyer, error: buyerErr } = await supabase
      .from("profiles")
      .select("wallet_balance")
      .eq("id", buyerId)
      .maybeSingle();
    if (buyerErr || !buyer) throw new Error("Buyer not found");

    const { error: balErr } = await supabase
      .from("profiles")
      .update({
        wallet_balance: Number(buyer.wallet_balance || 0) + amount,
        updated_at: nowIso(),
      })
      .eq("id", buyerId);
    throwIfError(balErr, "Error refunding buyer:");

    await updateOrder(orderId, { status: "cancelled" });

    await supabase.from("wallet_transactions").insert({
      id: newId(),
      order_id: orderId,
      buyer_id: buyerId,
      amount,
      type: "refund_auto",
      status: "completed",
      created_at: nowIso(),
    });

    await createAdminCancelNotification(
      orderId,
      order.buyerId,
      order.sellerId,
      order.amount,
    );

    if (chatId) {
      await sendSystemMessage(
        chatId,
        "❌ تم إلغاء الطلب من قبل البائع. تم استرداد المبلغ تلقائياً للمشتري.",
      );
    }
  } catch (e) {
    throw (console.error("Error cancelling order by seller:", e), e);
  }
};

const cancelOrderByBuyer = async (orderId, chatId = null) => {
  try {
    const order = await fetchOrder(orderId);
    if (!order) throw new Error("Order not found");
    if (
      order.status === "cancelled" ||
      order.status === "cancelled_by_admin" ||
      order.status === "awaiting_admin_review"
    ) {
      throw new Error("Order cancellation already requested");
    }

    await updateOrder(orderId, { status: "awaiting_admin_review" });

    const notifId = newId();
    await supabase.from("notifications").insert({
      id: notifId,
      user_id: "admin",
      role: "admin",
      type: "buyer_cancel_request",
      order_id: orderId,
      message:
        "قام أحد الأطراف بإلغاء الطلب — الرجاء مراجعة المحادثة واتخاذ القرار.",
      read: false,
      link: packMeta({
        buyerId: order.buyerId,
        sellerId: order.sellerId,
        amount: order.amount,
        status: "pending",
      }),
      created_at: nowIso(),
    });

    await createAdminCancelNotification(
      orderId,
      order.buyerId,
      order.sellerId,
      order.amount,
    );

    if (chatId) {
      await sendSystemMessage(
        chatId,
        "⏳ تم طلب إلغاء الطلب من قبل المشتري. جاري مراجعة الطلب من قبل الإدارة...",
      );
    }
  } catch (e) {
    throw (console.error("Error cancelling order by buyer:", e), e);
  }
};

const createDecisionNotifications = async ({
  buyerId,
  sellerId,
  orderId,
  amount,
  decision,
}) => {
  try {
    const { data: existing } = await supabase
      .from("notifications")
      .select("id, link")
      .eq("user_id", buyerId)
      .eq("order_id", orderId)
      .eq("type", "admin_decision");

    if (
      (existing || []).some((n) => unpackMeta(n.link).decision === decision)
    ) {
      console.log(
        "Notifications already exist for this decision, skipping...",
      );
      return;
    }

    const buyerMsg =
      decision === "released_to_buyer"
        ? "تم استرجاع مبلغ الخدمة إلى محفظتك."
        : "قام الأدمن بتحويل مبلغ الخدمة للبائع.";
    const sellerMsg =
      decision === "released_to_buyer"
        ? "قام الأدمن بإلغاء الطلب وإرجاع المبلغ للمشتري."
        : "تم إضافة مبلغ الخدمة إلى رصيدك.";

    await supabase.from("notifications").insert([
      {
        id: newId(),
        user_id: buyerId,
        role: "user",
        type: "admin_decision",
        order_id: orderId,
        message: buyerMsg,
        read: false,
        link: packMeta({ counterpartId: sellerId, amount, decision }),
        created_at: nowIso(),
      },
      {
        id: newId(),
        user_id: sellerId,
        role: "user",
        type: "admin_decision",
        order_id: orderId,
        message: sellerMsg,
        read: false,
        link: packMeta({ counterpartId: buyerId, amount, decision }),
        created_at: nowIso(),
      },
    ]);
  } catch (e) {
    throw (console.error("Error creating decision notifications:", e), e);
  }
};

const markAdminNotificationsAsRead = async (orderId) => {
  try {
    const { error } = await supabase
      .from("notifications")
      .update({ read: true, read_at: nowIso() })
      .eq("order_id", orderId)
      .eq("type", "order_cancel_requested");
    if (error) throw error;
  } catch (e) {
    console.error("Error marking admin notifications as read:", e);
  }
};

const adminReleaseToBuyer = async (
  notifId,
  orderId,
  amount,
  buyerId,
  sellerId,
) => {
  try {
    const { data: buyer, error: buyerErr } = await supabase
      .from("profiles")
      .select("wallet_balance")
      .eq("id", buyerId)
      .maybeSingle();
    if (buyerErr || !buyer) throw new Error("Buyer not found");

    const { error: balErr } = await supabase
      .from("profiles")
      .update({
        wallet_balance: Number(buyer.wallet_balance || 0) + Number(amount),
        updated_at: nowIso(),
      })
      .eq("id", buyerId);
    throwIfError(balErr, "Error updating buyer balance:");

    await updateOrder(orderId, { status: "cancelled_by_admin" });

    if (notifId) {
      await supabase
        .from("notifications")
        .update({
          read: true,
          read_at: nowIso(),
          link: packMeta({
            buyerId,
            sellerId,
            amount,
            status: "resolved",
            resolvedAt: nowIso(),
          }),
        })
        .eq("id", notifId);
    }

    await supabase.from("wallet_transactions").insert({
      id: newId(),
      order_id: orderId,
      buyer_id: buyerId,
      amount: Number(amount),
      type: "admin_refund",
      status: "completed",
      created_at: nowIso(),
    });

    await markAdminNotificationsAsRead(orderId);
    await createDecisionNotifications({
      buyerId,
      sellerId,
      orderId,
      amount,
      decision: "released_to_buyer",
    });
  } catch (err) {
    console.error("Error releasing to buyer:", err);
    throw err;
  }
};

const adminReleaseToSeller = async (
  notifId,
  orderId,
  amount,
  sellerId,
  buyerId,
) => {
  try {
    const fee = 0.1 * Number(amount);
    const netAmount = Number(amount) - fee;

    const { data: seller, error: sellerErr } = await supabase
      .from("profiles")
      .select("wallet_balance")
      .eq("id", sellerId)
      .maybeSingle();
    if (sellerErr || !seller) throw new Error("Seller not found");

    const { error: balErr } = await supabase
      .from("profiles")
      .update({
        wallet_balance: Number(seller.wallet_balance || 0) + netAmount,
        updated_at: nowIso(),
      })
      .eq("id", sellerId);
    throwIfError(balErr, "Error updating seller balance:");

    await updateOrder(orderId, { status: "completed_by_admin" });

    if (notifId) {
      await supabase
        .from("notifications")
        .update({
          read: true,
          read_at: nowIso(),
          link: packMeta({
            buyerId,
            sellerId,
            amount,
            status: "resolved",
            resolvedAt: nowIso(),
          }),
        })
        .eq("id", notifId);
    }

    await supabase.from("wallet_transactions").insert({
      id: newId(),
      order_id: orderId,
      seller_id: sellerId,
      buyer_id: buyerId,
      original_amount: Number(amount),
      seller_amount: netAmount,
      commission: fee,
      type: "admin_payout",
      status: "completed",
      created_at: nowIso(),
    });

    await markAdminNotificationsAsRead(orderId);
    await createDecisionNotifications({
      buyerId,
      sellerId,
      orderId,
      amount,
      decision: "released_to_seller",
    });
  } catch (err) {
    console.error("Error releasing to seller:", err);
    throw err;
  }
};

const subscribeToAdminNotifications = (callback) =>
  subscribeQuery({
    channelName: "admin-cancel-notifications",
    table: "notifications",
    filter: "role=eq.admin",
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("role", "admin")
        .in("type", ["buyer_cancel_request", "order_cancel_requested"])
        .eq("read", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || [])
        .map(notificationFromDb)
        .filter((n) => (n.status || "pending") === "pending");
    },
    onData: callback,
  });

const getAdminNotification = async (notifId) => {
  try {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("id", notifId)
      .maybeSingle();
    throwIfError(error, "Error fetching admin notification:");
    return notificationFromDb(data);
  } catch (e) {
    throw (console.error("Error fetching admin notification:", e), e);
  }
};

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

const checkReviewExists = async (orderId) => {
  try {
    const { data, error } = await supabase
      .from("reviews")
      .select("id")
      .eq("order_id", orderId)
      .maybeSingle();
    if (error && error.code !== "PGRST116") throw error;
    return !!data;
  } catch (e) {
    console.error("Error checking review existence:", e);
    return false;
  }
};

const updateSellerStats = async (sellerId) => {
  try {
    const { data, error } = await supabase
      .from("reviews")
      .select("rating")
      .eq("seller_id", sellerId);
    if (error) throw error;

    const ratings = data || [];
    if (ratings.length === 0) {
      await supabase
        .from("profiles")
        .update({
          seller_stats: { totalReviews: 0, averageRating: 0 },
          updated_at: nowIso(),
        })
        .eq("id", sellerId);
      return;
    }
    const total = ratings.length;
    const sum = ratings.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    const average = total > 0 ? sum / total : 0;
    await supabase
      .from("profiles")
      .update({
        seller_stats: {
          totalReviews: total,
          averageRating: Math.round(average * 10) / 10,
        },
        updated_at: nowIso(),
      })
      .eq("id", sellerId);
  } catch (e) {
    console.error("Error updating seller stats:", e);
  }
};

const submitReview = async (payload) => {
  try {
    const { orderId, rating, comment, sellerId, buyerId } = payload;
    if (!rating || rating < 1 || rating > 5) {
      throw new Error("التقييم يجب أن يكون بين 1 و 5");
    }
    if (await checkReviewExists(orderId)) {
      throw new Error("لقد قمت بتقييم هذا الطلب من قبل");
    }
    const id = newId();
    const { error } = await supabase.from("reviews").insert({
      id,
      seller_id: sellerId,
      buyer_id: buyerId,
      order_id: orderId,
      rating: parseInt(rating, 10),
      comment: comment || "",
      created_at: nowIso(),
    });
    throwIfError(error, "Error submitting review:");
    await updateSellerStats(sellerId);
    return { id, ...payload };
  } catch (e) {
    throw (console.error("Error submitting review:", e), e);
  }
};

const subscribeToSellerReviews = (sellerId, callback) => {
  if (!sellerId) {
    callback([]);
    return () => {};
  }
  return subscribeQuery({
    channelName: `reviews-${sellerId}`,
    table: "reviews",
    filter: `seller_id=eq.${sellerId}`,
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("seller_id", sellerId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(reviewFromDb);
    },
    onData: callback,
    onError: () => callback([]),
  });
};

const getSellerReviews = async (sellerId) => {
  try {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(reviewFromDb);
  } catch (e) {
    console.error("Error fetching seller reviews:", e);
    return [];
  }
};

// ---------------------------------------------------------------------------
// Withdrawals
// ---------------------------------------------------------------------------

const createWithdrawRequest = async (userId, bankData, customId = null) => {
  try {
    const {
      amount,
      fullName,
      iban,
      bankName,
      accountNumber,
      swiftCode,
      phoneNumber,
      email,
    } = bankData;

    if (!amount || amount <= 0) throw new Error("المبلغ يجب أن يكون أكبر من صفر");
    if (!(fullName && iban && bankName && accountNumber && swiftCode && phoneNumber)) {
      throw new Error("جميع بيانات البنك مطلوبة");
    }

    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("wallet_balance, email")
      .eq("id", userId)
      .maybeSingle();
    if (profileErr || !profile) throw new Error("المستخدم غير موجود");
    if (Number(profile.wallet_balance || 0) < amount) {
      throw new Error("المبلغ المطلوب أكبر من الرصيد المتاح");
    }

    const id = customId || newId();
    const { error } = await supabase.from("withdraw_requests").insert({
      id,
      user_id: userId,
      seller_id: userId,
      email: email || profile.email || "No Email",
      amount: parseFloat(amount),
      seller_bank_info: {
        fullName,
        iban: String(iban).replace(/\s/g, ""),
        bankName,
        accountNumber,
        swiftCode,
        phoneNumber,
      },
      status: "pending",
      withdraw_id: customId || null,
      created_at: nowIso(),
      updated_at: nowIso(),
    });
    throwIfError(error, "Error creating withdrawal request:");

    await supabase.from("notifications").insert({
      id: newId(),
      user_id: "admin",
      role: "admin",
      type: "withdraw_request",
      withdraw_id: id,
      message: `طلب سحب رصيد جديد من ${fullName}`,
      read: false,
      link: packMeta({ userId, amount: parseFloat(amount) }),
      created_at: nowIso(),
    });

    return id;
  } catch (e) {
    throw (console.error("Error creating withdrawal request:", e), e);
  }
};

const subscribeToWithdrawRequests = (userId, callback) => {
  if (!userId) {
    callback([]);
    return () => {};
  }
  return subscribeQuery({
    channelName: `withdraw-${userId}`,
    table: "withdraw_requests",
    filter: `user_id=eq.${userId}`,
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("withdraw_requests")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(withdrawFromDb);
    },
    onData: callback,
    onError: () => callback([]),
  });
};

const subscribeToPendingWithdrawRequests = (callback) =>
  subscribeQuery({
    channelName: "withdraw-pending",
    table: "withdraw_requests",
    filter: "status=eq.pending",
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("withdraw_requests")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(withdrawFromDb);
    },
    onData: callback,
  });

const subscribeToAllWithdrawRequestsAdmin = (callback) =>
  subscribeQuery({
    channelName: "withdraw-all-admin",
    table: "withdraw_requests",
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("withdraw_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(withdrawFromDb);
    },
    onData: callback,
  });

const approveWithdrawRequest = async (requestId) => {
  try {
    const { error } = await supabase.rpc("approve_withdraw_request", {
      p_request_id: requestId,
    });
    throwIfError(error, "Error approving withdrawal request:");

    await supabase
      .from("notifications")
      .update({ read: true, read_at: nowIso() })
      .eq("withdraw_id", requestId)
      .eq("role", "admin")
      .eq("read", false);
  } catch (error) {
    console.error("Error approving withdrawal request:", error);
    throw error;
  }
};

const subscribeToWithdrawRequest = (requestId, callback) => {
  if (!requestId) {
    callback(null);
    return () => {};
  }
  return subscribeQuery({
    channelName: `withdraw-one-${requestId}`,
    table: "withdraw_requests",
    filter: `id=eq.${requestId}`,
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("withdraw_requests")
        .select("*")
        .eq("id", requestId)
        .maybeSingle();
      if (error) throw error;
      return withdrawFromDb(data);
    },
    onData: callback,
    onError: () => callback(null),
  });
};

// ---------------------------------------------------------------------------
// Wallet
// ---------------------------------------------------------------------------

const getWalletBalance = async (userId) => {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("wallet_balance")
      .eq("id", userId)
      .maybeSingle();
    if (error) throw error;
    return Number(data?.wallet_balance || 0);
  } catch (e) {
    console.error("Error getting wallet balance:", e);
    return 0;
  }
};

const subscribeToWalletBalance = (userId, callback) => {
  if (!userId) {
    callback(0);
    return () => {};
  }
  return subscribeQuery({
    channelName: `wallet-${userId}`,
    table: "profiles",
    filter: `id=eq.${userId}`,
    fetchRows: async () => getWalletBalance(userId),
    onData: callback,
    onError: () => callback(0),
  });
};

const markNotificationAsRead = async (notificationId) => {
  try {
    const { error } = await supabase
      .from("notifications")
      .update({ read: true, read_at: nowIso() })
      .eq("id", notificationId);
    throwIfError(error, "Error marking notification as read:");
  } catch (e) {
    throw (console.error("Error marking notification as read:", e), e);
  }
};

const markAllNotificationsAsRead = async (userId) => {
  try {
    const { error } = await supabase
      .from("notifications")
      .update({ read: true, read_at: nowIso() })
      .eq("user_id", userId)
      .eq("read", false);
    throwIfError(error, "Error marking all notifications as read:");
  } catch (e) {
    throw (console.error("Error marking all notifications as read:", e), e);
  }
};

// ---------------------------------------------------------------------------
// Problem reports
// ---------------------------------------------------------------------------

const createProblemReport = async (payload) => {
  try {
    const { orderId, serviceId, sellerId, buyerId } = payload;
    if (!orderId || !sellerId || !buyerId) {
      throw new Error("بيانات التقرير غير مكتملة");
    }

    const { data: existing, error: existErr } = await supabase
      .from("problem_reports")
      .select("id")
      .eq("order_id", orderId)
      .eq("status", "pending")
      .limit(1);
    if (existErr) throw existErr;
    if (existing?.length) throw new Error("تم الإبلاغ عن هذا الطلب مسبقاً");

    const id = newId();
    const { error } = await supabase.from("problem_reports").insert({
      id,
      order_id: orderId,
      service_id: serviceId || null,
      seller_id: sellerId,
      buyer_id: buyerId,
      message: "Seller reported an issue. Admin will review the chat.",
      status: "pending",
      created_at: nowIso(),
    });
    throwIfError(error, "Error creating problem report:");
    return id;
  } catch (e) {
    throw (console.error("Error creating problem report:", e), e);
  }
};

const subscribeToProblemReports = (callback) =>
  subscribeQuery({
    channelName: "problem-reports",
    table: "problem_reports",
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("problem_reports")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return Promise.all(
        (data || []).map(async (row) => {
          const report = problemReportFromDb(row);
          try {
            if (report.orderId) report.order = await fetchOrder(report.orderId);
            if (report.sellerId)
              report.seller = await getUserPublicData(report.sellerId);
            if (report.buyerId)
              report.buyer = await getUserPublicData(report.buyerId);
            if (report.serviceId)
              report.service = await getServiceById(report.serviceId);
          } catch (err) {
            console.error("Error fetching report data:", err);
          }
          return report;
        }),
      );
    },
    onData: callback,
    onError: () => callback([]),
  });

const subscribeToPendingProblemReportsCount = (callback) =>
  subscribeQuery({
    channelName: "problem-reports-pending-count",
    table: "problem_reports",
    filter: "status=eq.pending",
    fetchRows: async () => {
      const { count, error } = await supabase
        .from("problem_reports")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      if (error) throw error;
      return count ?? 0;
    },
    onData: callback,
    onError: () => callback(0),
  });

const markReportAsReviewed = async (reportId, adminNotes = "") => {
  try {
    const patch = {
      status: "reviewed",
      resolved_at: nowIso(),
    };
    if (adminNotes) {
      const { data } = await supabase
        .from("problem_reports")
        .select("message")
        .eq("id", reportId)
        .maybeSingle();
      patch.message = [data?.message, `Admin notes: ${adminNotes}`]
        .filter(Boolean)
        .join("\n");
    }
    const { error } = await supabase
      .from("problem_reports")
      .update(patch)
      .eq("id", reportId);
    throwIfError(error, "Error marking report as reviewed:");
  } catch (e) {
    throw (console.error("Error marking report as reviewed:", e), e);
  }
};

const hasOrderPendingReport = async (orderId) => {
  try {
    const { data, error } = await supabase
      .from("problem_reports")
      .select("id")
      .eq("order_id", orderId)
      .eq("status", "pending")
      .limit(1);
    if (error) throw error;
    return (data || []).length > 0;
  } catch (e) {
    console.error("Error checking pending report:", e);
    return false;
  }
};

const createAdminNotification = async (type, message, data = {}) => {
  try {
    const { serviceId, orderId, withdrawId, viewerId, ...rest } = data;
    await supabase.from("notifications").insert({
      id: newId(),
      user_id: "admin",
      role: "admin",
      type,
      message,
      read: false,
      service_id: serviceId || null,
      order_id: orderId || null,
      withdraw_id: withdrawId || null,
      viewer_id: viewerId || null,
      link: Object.keys(rest).length ? packMeta(rest) : null,
      created_at: nowIso(),
    });
  } catch (error) {
    console.error("Error creating admin notification:", error);
  }
};

const subscribeToGeneralAdminNotifications = (callback) =>
  subscribeQuery({
    channelName: "admin-general-notifications",
    table: "notifications",
    filter: "role=eq.admin",
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("role", "admin")
        .eq("read", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(notificationFromDb);
    },
    onData: callback,
  });

const markAdminGeneralNotificationsAsRead = async () => {
  try {
    const { error } = await supabase
      .from("notifications")
      .update({ read: true, read_at: nowIso() })
      .eq("role", "admin")
      .eq("read", false);
    if (error) throw error;
  } catch (error) {
    console.error("Error marking admin notifications as read:", error);
  }
};

// ---------------------------------------------------------------------------
// Wallet purchase / recharge (RPCs)
// ---------------------------------------------------------------------------

const rechargeWallet = async (userId, orderId, amount) => {
  try {
    const { error } = await supabase.rpc("recharge_wallet", {
      p_user_id: userId,
      p_amount: amount,
      p_order_id: orderId,
      p_payment_reference: orderId,
    });
    throwIfError(error, "Error recharging wallet:");

    const { data: order } = await supabase
      .from("orders")
      .select("id")
      .eq("id", orderId)
      .maybeSingle();
    if (order) {
      await updateOrder(orderId, { status: "completed" });
    }
  } catch (error) {
    console.error("Error recharging wallet:", error);
    throw error;
  }
};

const purchaseServiceWithWallet = async (orderData) => {
  try {
    const {
      orderId,
      buyerId,
      sellerId,
      serviceId,
      serviceTitle,
      amount,
      totalAmount,
      platformProfit,
    } = orderData;

    const baseAmount = Number(amount ?? totalAmount);
    const chargeAmount = Number(totalAmount ?? amount);
    const platformFee =
      platformProfit != null ? Number(platformProfit) : baseAmount * 0.1;
    const sellerAmount = baseAmount - platformFee;

    const orderNumber = await generateOrderNumberLocal();

    const { error } = await supabase.rpc("purchase_service_with_wallet", {
      p_order_id: orderId,
      p_buyer_id: buyerId,
      p_seller_id: sellerId,
      p_service_id: serviceId || null,
      p_service_title: serviceTitle || null,
      p_amount: chargeAmount,
      p_platform_fee: platformFee,
      p_seller_amount: sellerAmount,
      p_chat_id: null,
      p_order_number: orderNumber,
    });
    throwIfError(error, "Error purchasing with wallet:");

    // Persist extra order fields the RPC does not set
    const extra = orderToDb({
      taxAmount: orderData.taxAmount,
      taxRate: orderData.taxRate,
      description: orderData.description,
      type: orderData.type || "purchase",
      totalAmount: chargeAmount,
      amount: baseAmount,
    });
    delete extra.updated_at;
    await supabase
      .from("orders")
      .update({ ...extra, updated_at: nowIso() })
      .eq("id", orderId);

    return { success: true };
  } catch (error) {
    console.error("Error purchasing with wallet:", error);
    if (error?.message?.includes("Insufficient")) {
      throw new Error("رصيد المحفظة غير كافٍ لإتمام عملية الشراء");
    }
    if (
      error?.message?.includes("Buyer not found") ||
      error?.message?.includes("المستخدم")
    ) {
      throw new Error("المستخدم غير موجود");
    }
    throw error;
  }
};

const purchaseServiceDeferred = async (orderData) => {
  try {
    const {
      orderId,
      buyerId,
      sellerId,
      amount,
      serviceId,
      serviceTitle,
    } = orderData;

    const deferredAmount = Number(amount);
    const orderNumber = await generateOrderNumberLocal();

    const { error } = await supabase.from("orders").insert({
      id: orderId,
      order_number: orderNumber,
      service_id: serviceId,
      service_title: serviceTitle,
      buyer_id: buyerId,
      seller_id: sellerId,
      amount: deferredAmount,
      total_amount: 0,
      tax_amount: 0,
      tax_rate: 0,
      description: orderData.description || null,
      type: "deferred_payment",
      status: "in_progress",
      payment_method: "deferred",
      payment_type: "deferred_payment",
      deferred_amount: deferredAmount,
      deferred_payment_status: "pending",
      created_at: nowIso(),
      updated_at: nowIso(),
    });
    throwIfError(error, "Error creating deferred order:");

    const chatId = newId();
    const lastMessage = "تم بدء الطلب (الدفع بعد الإنجاز). 🎉";
    const { error: chatErr } = await supabase.from("chats").insert({
      id: chatId,
      order_id: orderId,
      service_id: serviceId,
      service_title: serviceTitle,
      buyer_id: buyerId,
      seller_id: sellerId,
      participants: [buyerId, sellerId],
      amount,
      last_message: lastMessage,
      last_message_ar: lastMessage,
      created_at: nowIso(),
      updated_at: nowIso(),
      last_updated: nowIso(),
    });
    throwIfError(chatErr, "Error creating deferred chat:");

    await sendSystemMessage(
      chatId,
      "تم بدء الطلب (الدفع بعد الإنجاز للجمعيات). سيتم الدفع بعد استلام الخدمة وتقييمها. 🎉",
    );
    await updateOrder(orderId, { chatId });

    return { success: true, chatId };
  } catch (error) {
    console.error("Error creating deferred payment order:", error);
    throw error;
  }
};

const sendDeferredPaymentNotification = async (order) => {
  try {
    const deferredAmount = order.deferredAmount || Number(order.amount);
    await supabase.from("notifications").insert({
      id: newId(),
      user_id: order.buyerId,
      role: "user",
      type: "deferred_payment_due",
      order_id: order.id,
      message: `مطلوب سداد مبلغ ${Number(deferredAmount).toFixed(2)} ريال عن خدمة "${order.serviceTitle || "خدمة"}" — يمكنك الدفع بالبطاقة أو تحويل بنكي.`,
      read: false,
      link: packMeta({
        serviceTitle: order.serviceTitle || "خدمة",
        originalAmount: order.amount,
        deferredAmount,
        requiresAction: true,
      }),
      created_at: nowIso(),
    });
  } catch (error) {
    console.error("Error sending deferred payment notification:", error);
    throw error;
  }
};

const submitDeferredPaymentDocument = async (
  orderId,
  buyerId,
  documentBase64,
  fileName,
) => {
  try {
    await updateOrder(orderId, {
      deferredPaymentStatus: "paid_transfer",
      paymentReference: packMeta({
        transferDocument: documentBase64,
        transferDocumentName: fileName,
        transferSubmittedAt: nowIso(),
      }),
    });

    const order = await fetchOrder(orderId);

    await supabase.from("notifications").insert({
      id: newId(),
      user_id: "admin",
      role: "admin",
      type: "deferred_bank_transfer",
      order_id: orderId,
      message: `قام المشتري بإرفاق مستند تحويل بنكي لسداد خدمة "${order?.serviceTitle || "خدمة"}" — المبلغ: ${Number(order?.deferredAmount || 0).toFixed(2)} ريال`,
      read: false,
      link: packMeta({
        buyerId,
        serviceTitle: order?.serviceTitle || "خدمة",
        deferredAmount: order?.deferredAmount || 0,
        documentBase64,
        documentName: fileName,
        transferDocument: documentBase64,
        transferDocumentName: fileName,
      }),
      created_at: nowIso(),
    });

    const { data: notifs } = await supabase
      .from("notifications")
      .select("id, link")
      .eq("user_id", buyerId)
      .eq("order_id", orderId)
      .eq("type", "deferred_payment_due");

    for (const n of notifs || []) {
      const meta = unpackMeta(n.link);
      await supabase
        .from("notifications")
        .update({
          read: true,
          read_at: nowIso(),
          link: packMeta({
            ...meta,
            requiresAction: false,
            resolvedMethod: "bank_transfer",
            resolvedAt: nowIso(),
          }),
        })
        .eq("id", n.id);
    }

    return { success: true };
  } catch (error) {
    console.error("Error submitting deferred payment document:", error);
    throw error;
  }
};

const enrichDeferredOrder = (order) => {
  if (!order) return order;
  const refMeta = unpackMeta(order.paymentReference);
  if (refMeta.transferDocument) {
    order.transferDocument = refMeta.transferDocument;
    order.transferDocumentName = refMeta.transferDocumentName;
    order.transferSubmittedAt = refMeta.transferSubmittedAt;
  }
  return order;
};

const subscribeToPendingDeferredPayments = (callback) =>
  subscribeQuery({
    channelName: "deferred-paid-transfer",
    table: "orders",
    filter: "deferred_payment_status=eq.paid_transfer",
    fetchRows: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("deferred_payment_status", "paid_transfer")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((row) => enrichDeferredOrder(orderFromDb(row)));
    },
    onData: callback,
  });

const approveDeferredPaymentDocument = async (orderId) => {
  try {
    const order = await fetchOrder(orderId);
    if (!order) throw new Error("الطلب غير موجود");

    await updateOrder(orderId, { deferredPaymentStatus: "confirmed" });
    await markOrderAsCompleted(orderId, order.chatId);

    const { data: notifs } = await supabase
      .from("notifications")
      .select("id")
      .eq("role", "admin")
      .eq("order_id", orderId)
      .eq("type", "deferred_bank_transfer");

    if (notifs?.length) {
      await supabase
        .from("notifications")
        .update({ read: true, read_at: nowIso() })
        .in(
          "id",
          notifs.map((n) => n.id),
        );
    }

    return { success: true };
  } catch (error) {
    console.error("Error approving deferred payment document:", error);
    throw error;
  }
};

// ---------------------------------------------------------------------------
// Discount codes & promo banner
// ---------------------------------------------------------------------------

const getAllDiscountCodes = async () => {
  try {
    const { data, error } = await supabase.from("discount_codes").select("*");
    if (error) throw error;
    return (data || []).map(discountFromDb);
  } catch (e) {
    console.error("Error getting discount codes:", e);
    return [];
  }
};

const addDiscountCode = async (codeData) => {
  try {
    const id = newId();
    const percent =
      codeData.percentage != null
        ? Number(codeData.percentage)
        : codeData.percentOff != null
          ? Number(codeData.percentOff)
          : null;
    const { error } = await supabase.from("discount_codes").insert({
      id,
      code: String(codeData.code || "").toUpperCase(),
      percent_off: percent,
      amount_off: codeData.amountOff != null ? Number(codeData.amountOff) : null,
      active: codeData.active !== false,
      max_uses: codeData.maxUses ?? null,
      used_count: codeData.usedCount ?? 0,
      expires_at: codeData.expiresAt || null,
      metadata: { ...codeData, percentage: percent },
      created_at: nowIso(),
    });
    throwIfError(error, "Error adding discount code:");
    return { success: true, id };
  } catch (e) {
    console.error("Error adding discount code:", e);
    throw e;
  }
};

const updateDiscountCode = async (id, codeData) => {
  try {
    const patch = {};
    if (codeData.code !== undefined) patch.code = String(codeData.code).toUpperCase();
    if (codeData.percentage !== undefined) patch.percent_off = Number(codeData.percentage);
    if (codeData.percentOff !== undefined) patch.percent_off = Number(codeData.percentOff);
    if (codeData.amountOff !== undefined) patch.amount_off = Number(codeData.amountOff);
    if (codeData.active !== undefined) patch.active = codeData.active;
    if (codeData.maxUses !== undefined) patch.max_uses = codeData.maxUses;
    if (codeData.usedCount !== undefined) patch.used_count = codeData.usedCount;
    if (codeData.expiresAt !== undefined) patch.expires_at = codeData.expiresAt;
    patch.metadata = { ...codeData };

    const { error } = await supabase
      .from("discount_codes")
      .update(patch)
      .eq("id", id);
    throwIfError(error, "Error updating discount code:");
    return { success: true };
  } catch (e) {
    console.error("Error updating discount code:", e);
    throw e;
  }
};

const deleteDiscountCode = async (id) => {
  try {
    const { error } = await supabase
      .from("discount_codes")
      .delete()
      .eq("id", id);
    throwIfError(error, "Error deleting discount code:");
    return { success: true };
  } catch (e) {
    console.error("Error deleting discount code:", e);
    throw e;
  }
};

const validateDiscountCode = async (codeText) => {
  try {
    const { data, error } = await supabase
      .from("discount_codes")
      .select("*")
      .eq("code", String(codeText || "").toUpperCase())
      .maybeSingle();
    if (error) throw error;
    if (!data) return { valid: false, message: "كود الخصم غير صحيح" };
    if (data.active === false) {
      return { valid: false, message: "كود الخصم غير صحيح" };
    }
    const percentage = Number(
      data.percent_off ?? data.metadata?.percentage ?? 0,
    );
    return { valid: true, percentage, id: data.id };
  } catch (e) {
    console.error("Error validating discount code:", e);
    return { valid: false, message: "حدث خطأ أثناء التحقق من كود الخصم" };
  }
};

const DEFAULT_PROMO = {
  enabled: true,
  discountCode: "WELCOME30",
  discountPercentage: 30,
  title: "عرض ترحيبي",
};

const getPromoBannerSettings = async () => {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "promoBanner")
      .maybeSingle();
    if (error) throw error;
    if (data?.value && typeof data.value === "object") return data.value;
    return { ...DEFAULT_PROMO };
  } catch (e) {
    console.error("Error getting promo banner settings:", e);
    return { ...DEFAULT_PROMO };
  }
};

const updatePromoBannerSettings = async (settings) => {
  try {
    const { error } = await supabase.from("site_settings").upsert({
      key: "promoBanner",
      value: { ...settings },
      updated_at: nowIso(),
    });
    throwIfError(error, "Error updating promo banner settings:");
    return { success: true };
  } catch (e) {
    console.error("Error updating promo banner settings:", e);
    throw e;
  }
};

const subscribeToPromoBannerSettings = (callback) =>
  subscribeQuery({
    channelName: "promo-banner",
    table: "site_settings",
    filter: "key=eq.promoBanner",
    fetchRows: async () => getPromoBannerSettings(),
    onData: callback,
    onError: () => callback({ ...DEFAULT_PROMO }),
  });

// ---------------------------------------------------------------------------
// Service viewers
// ---------------------------------------------------------------------------

const getServiceViewers = async (serviceId, ownerId = null) => {
  if (!serviceId) return [];

  const viewersMap = new Map();

  try {
    const { data, error } = await supabase
      .from("service_views")
      .select("*")
      .eq("service_id", serviceId)
      .order("last_viewed_at", { ascending: false });
    if (error) throw error;

    const viewerIds = (data || []).map((r) => r.viewer_id);
    let profilesById = {};
    if (viewerIds.length) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, username, profile_image_url, job_title")
        .in("id", viewerIds);
      profilesById = Object.fromEntries(
        (profiles || []).map((p) => [p.id, p]),
      );
    }

    for (const row of data || []) {
      const profile = profilesById[row.viewer_id];
      viewersMap.set(row.viewer_id, {
        id: row.viewer_id,
        viewerId: row.viewer_id,
        viewerName: profile?.full_name || "مستخدم من إنالة",
        viewerUsername: profile?.username || "",
        viewerPhoto: profile?.profile_image_url || "",
        viewerJobTitle: profile?.job_title || "",
        lastViewedAt: row.last_viewed_at || null,
        viewCount: row.view_count || 1,
      });
    }
  } catch (err) {
    console.warn("Could not fetch service_views:", err);
  }

  if (ownerId) {
    try {
      const { data: notifs, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", ownerId)
        .eq("type", "service_view");
      if (error) throw error;
      for (const row of notifs || []) {
        const n = notificationFromDb(row);
        if (n.serviceId === serviceId && n.viewerId && !viewersMap.has(n.viewerId)) {
          viewersMap.set(n.viewerId, {
            id: n.viewerId,
            viewerId: n.viewerId,
            viewerName: n.viewerName || "مستخدم من إنالة",
            viewerUsername: n.viewerUsername || "",
            viewerPhoto: n.viewerPhoto || "",
            viewerJobTitle: "",
            lastViewedAt: n.createdAt || null,
            viewCount: 1,
          });
        }
      }
    } catch (notifErr) {
      console.warn("Could not fetch legacy view notifications:", notifErr);
    }
  }

  const viewersList = Array.from(viewersMap.values());
  viewersList.sort((a, b) => {
    const timeA = a.lastViewedAt ? new Date(a.lastViewedAt).getTime() : 0;
    const timeB = b.lastViewedAt ? new Date(b.lastViewedAt).getTime() : 0;
    return timeB - timeA;
  });
  return viewersList;
};

// ---------------------------------------------------------------------------
// Named exports (same surface as the former Firestore module)
// ---------------------------------------------------------------------------

export {
  fetchOrder,
  updateOrder,
  updateOrderStatus,
  subscribeToOrders,
  subscribeToSellerIncomingOrders,
  subscribeToIncomingOrdersCount,
  subscribeToBuyerOrdersCount,
  getOrderByChatId,
  createChat,
  createOrderChat,
  sendSystemMessage,
  sendMessage,
  subscribeToMessages,
  getChatById,
  getServiceById,
  updateServiceData,
  deleteService,
  getUserPublicData,
  getUserFullData,
  toggleFavoriteService,
  checkIsFavorite,
  getUserFavorites,
  creditSellerBalance,
  markOrderAsCompleted,
  getUserTransactions,
  createNotification,
  subscribeToNotifications,
  cancelOrderBySeller,
  cancelOrderByBuyer,
  adminReleaseToBuyer,
  adminReleaseToSeller,
  subscribeToAdminNotifications,
  getAdminNotification,
  checkReviewExists,
  submitReview,
  subscribeToSellerReviews,
  createWithdrawRequest,
  subscribeToWithdrawRequests,
  subscribeToWithdrawRequest,
  getWalletBalance,
  subscribeToWalletBalance,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getSellerReviews,
  createProblemReport,
  subscribeToProblemReports,
  subscribeToPendingProblemReportsCount,
  markReportAsReviewed,
  hasOrderPendingReport,
  createAdminNotification,
  subscribeToGeneralAdminNotifications,
  markAdminGeneralNotificationsAsRead,
  subscribeToPendingWithdrawRequests,
  subscribeToAllWithdrawRequestsAdmin,
  approveWithdrawRequest,
  rechargeWallet,
  purchaseServiceWithWallet,
  purchaseServiceDeferred,
  sendDeferredPaymentNotification,
  submitDeferredPaymentDocument,
  subscribeToPendingDeferredPayments,
  approveDeferredPaymentDocument,
  getAllDiscountCodes,
  addDiscountCode,
  updateDiscountCode,
  deleteDiscountCode,
  validateDiscountCode,
  getPromoBannerSettings,
  updatePromoBannerSettings,
  subscribeToPromoBannerSettings,
  getServiceViewers,
};
