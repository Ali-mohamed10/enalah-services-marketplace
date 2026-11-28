import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { subscribeToOrders } from "../../services/firebaseService";
import { getDisplayOrderNumber } from "../../utils/getDisplayOrderNumber";
import {
  Store,
  CalendarToday,
  Person,
  AttachMoney,
  ArrowForward,
  Chat,
  Cancel,
  CheckCircle,
  AccessTime,
  ShoppingBag,
  Payment,
} from "@mui/icons-material";
import { batchGetUsers, batchGetServices } from "../../utils/userCache";
import SEO from "../../Components/SEO/SEO";
import { formatDate, parseDate } from "../../utils/dateUtils";

/**
 * OrdersPage Component - PERFORMANCE OPTIMIZED
 * Displays user orders with 3 tabs:
 * - In Progress (status: in_progress or paid)
 * - Completed (status: completed)
 * - Cancelled (status: cancelled)
 */
const OrdersPage = () => {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("in_progress");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Batch enrich orders with user and service data to eliminate N+1 waterfall
  const enrichOrders = useCallback(
    async (rawOrders) => {
      if (!rawOrders || rawOrders.length === 0) return [];
      if (!user) return rawOrders;

      // 1. Gather missing party IDs and service IDs
      const otherPartyIds = rawOrders.map((o) =>
        user.uid === o.buyerId ? o.sellerId : o.buyerId
      ).filter(Boolean);

      const missingServiceIds = rawOrders
        .filter((o) => o.serviceId && !o.serviceTitle)
        .map((o) => o.serviceId);

      // 2. Fetch in batch parallel
      const [usersMap, servicesMap] = await Promise.all([
        batchGetUsers(otherPartyIds),
        batchGetServices(missingServiceIds),
      ]);

      // 3. Map back to orders
      return rawOrders.map((order) => {
        const enriched = { ...order };
        const otherPartyId =
          user.uid === order.buyerId ? order.sellerId : order.buyerId;

        if (otherPartyId && usersMap[otherPartyId]) {
          enriched.otherParty = usersMap[otherPartyId];
        }

        if (order.serviceId && !order.serviceTitle && servicesMap[order.serviceId]) {
          const service = servicesMap[order.serviceId];
          enriched.serviceTitle = service.title;
          enriched.serviceImage = service.images?.[0] || service.image || service.coverImageUrl || service.coverImageBase64;
        }

        return enriched;
      });
    },
    [user],
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth/signin");
      return;
    }

    setLoading(true);

    let isCancelled = false;
    let buyerOrders = [];
    let sellerOrders = [];

    const syncAndEnrich = async () => {
      if (isCancelled) return;

      const combined = [...buyerOrders, ...sellerOrders];
      const unique = Array.from(
        new Map(combined.map((item) => [item.id, item])).values(),
      );

      unique.sort(
        (a, b) =>
          (parseDate(b.createdAt)?.getTime() || 0) -
          (parseDate(a.createdAt)?.getTime() || 0),
      );

      const enriched = await enrichOrders(unique);
      if (!isCancelled) {
        setOrders(enriched);
        setLoading(false);
      }
    };

    // Concurrently subscribe to both buyer and seller collections with isolated unsubs
    const unsubBuyer = subscribeToOrders(user.uid, "buyer", (ordersList) => {
      buyerOrders = ordersList || [];
      syncAndEnrich();
    });

    const unsubSeller = subscribeToOrders(user.uid, "seller", (ordersList) => {
      sellerOrders = ordersList || [];
      syncAndEnrich();
    });

    return () => {
      isCancelled = true;
      if (typeof unsubBuyer === "function") unsubBuyer();
      if (typeof unsubSeller === "function") unsubSeller();
    };
  }, [user, authLoading, navigate, enrichOrders]);

  // Filter orders based on active tab
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (activeTab === "in_progress") {
        return order.status === "in_progress" || order.status === "paid";
      }
      if (activeTab === "completed") {
        return order.status === "completed";
      }
      if (activeTab === "cancelled") {
        return order.status === "cancelled";
      }
      return true;
    });
  }, [orders, activeTab]);

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case "paid":
      case "in_progress":
        return "text-main bg-main-soft border-main/20";
      case "completed":
        return "text-green-600 bg-green-50 border-green-200";
      case "cancelled":
        return "text-red-600 bg-red-50 border-red-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  // Get status text and icon
  const getStatusInfo = (status) => {
    switch (status) {
      case "paid":
        return { text: "تم الدفع", icon: AttachMoney };
      case "in_progress":
        return { text: "جاري التنفيذ", icon: AccessTime };
      case "completed":
        return { text: "مكتمل", icon: CheckCircle };
      case "cancelled":
        return { text: "ملغي", icon: Cancel };
      default:
        return { text: status, icon: AccessTime };
    }
  };



  // Navigate to chat
  const handleOpenChat = (order) => {
    if (order.chatId) {
      navigate(`/chat/${order.chatId}`);
    } else {
      // If no chatId, navigate to orders chat route
      navigate(`/orders/${order.id}/chat`);
    }
  };

  if (authLoading) return null;

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-gray-50 to-main-soft/30 py-8 px-4 sm:px-6 lg:px-8"
      dir="rtl"
    >
      <SEO
        title="طلباتي | منصة إنالة"
        description="متابعة وإدارة طلبات الشراء والبيع الخاصة بك في منصة إنالة."
        noIndex={true}
      />
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-main-soft rounded-xl">
            <ShoppingBag className="text-main text-3xl" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">طلباتي</h1>
            <p className="text-gray-500 text-sm mt-1">
              إدارة جميع طلبات الشراء والبيع
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-1.5 mb-8">
          <div className="flex gap-2">
            {[
              {
                id: "in_progress",
                label: "جاري التنفيذ",
                icon: AccessTime,
                count: orders.filter(
                  (o) => o.status === "in_progress" || o.status === "paid",
                ).length,
              },
              {
                id: "completed",
                label: "مكتملة",
                icon: CheckCircle,
                count: orders.filter((o) => o.status === "completed").length,
              },
              {
                id: "cancelled",
                label: "ملغية",
                icon: Cancel,
                count: orders.filter((o) => o.status === "cancelled").length,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold transition-all ${
                  activeTab === tab.id
                    ? "bg-main text-white shadow-lg shadow-main/20"
                    : "text-gray-500 hover:bg-gray-50"
                }`}
              >
                <tab.icon fontSize="small" />
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      activeTab === tab.id
                        ? "bg-white/20 text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white h-40 rounded-2xl animate-pulse border border-gray-100"
              />
            ))}
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="space-y-4">
              {filteredOrders.map((order) => {
                const statusInfo = getStatusInfo(order.status);
                const StatusIcon = statusInfo.icon;
                const isBuyer = user.uid === order.buyerId;

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all animate-fade-up"
                    style={{ animationDelay: `${orders.indexOf(order) * 0.05}s` }}
                  >
                    <div className="p-6">
                      <div className="flex flex-col lg:flex-row gap-6">
                        {/* Service Image */}
                        {order.serviceImage && (
                          <div className="shrink-0">
                            <img
                              src={order.serviceImage}
                              alt={order.serviceTitle}
                              className="w-full lg:w-28 h-28 rounded-xl object-cover"
                            />
                          </div>
                        )}

                        {/* Order Info */}
                        <div className="flex-1 min-w-0">
                          {/* Header Row */}
                          <div className="flex items-start justify-between gap-4 mb-4">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-bold text-gray-900 truncate mb-1">
                                {order.serviceTitle || "خدمة"}
                              </h3>
                              <div className="flex items-center gap-2 flex-wrap">
                                {/* Status Badge */}
                                <span
                                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold border ${getStatusColor(
                                    order.status,
                                  )}`}
                                >
                                  <StatusIcon fontSize="small" />
                                  {statusInfo.text}
                                </span>

                                {/* Role Badge */}
                                <span
                                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                    isBuyer
                                      ? "bg-purple-50 text-purple-600 border border-purple-200"
                                      : "bg-orange-50 text-orange-600 border border-orange-200"
                                  }`}
                                >
                                  {isBuyer ? "🛒 طالب خدمة" : "💼 مقدم خدمة"}
                                </span>

                                {/* Deferred Payment Badge */}
                                {(order.paymentType === "deferred_payment" || order.type === "deferred_payment") && (
                                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-600 border border-amber-200">
                                    ⏰ دفع مؤجل
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Order ID */}
                            <span className="text-gray-400 text-sm font-mono shrink-0">
                              #{getDisplayOrderNumber(order)}
                            </span>
                          </div>

                          {/* Details Row */}
                          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4">
                            {/* Amount */}
                            <div className="flex items-center gap-1.5">
                              <AttachMoney
                                fontSize="small"
                                className="text-green-500"
                              />
                              <span className="font-bold text-green-600">
                                {order.amount} ريال
                              </span>
                              {order.taxAmount > 0 && (
                                <span className="text-xs text-main">
                                  (+{order.taxAmount.toFixed(2)} ضريبة)
                                </span>
                              )}
                            </div>

                            {/* Other Party */}
                            {order.otherParty && (
                              <div className="flex items-center gap-1.5">
                                {isBuyer ? (
                                  <Store
                                    fontSize="small"
                                    className="text-gray-400"
                                  />
                                ) : (
                                  <Person
                                    fontSize="small"
                                    className="text-gray-400"
                                  />
                                )}
                                <span>
                                  {isBuyer ? "مقدم الخدمة:" : "طالب الخدمة:"}{" "}
                                  <span className="font-medium text-gray-800">
                                    {order.otherParty.fullName}
                                  </span>
                                </span>
                                {(order.otherParty.profileImageUrl || order.otherParty.profileImageBase64) && (
                                  <img
                                    src={order.otherParty.profileImageUrl || order.otherParty.profileImageBase64}
                                    alt={order.otherParty.fullName}
                                    loading="lazy"
                                    className="w-5 h-5 rounded-full object-cover"
                                  />
                                )}
                              </div>
                            )}

                            {/* Date */}
                            <div className="flex items-center gap-1.5">
                              <CalendarToday
                                fontSize="small"
                                className="text-gray-400"
                              />
                              <span>{formatDate(order.createdAt)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            onClick={() => handleOpenChat(order)}
                            className="flex items-center gap-2 px-5 py-2.5 bg-main text-white rounded-xl font-bold hover:bg-main-muted transition-all transform hover:scale-[1.02] shadow-lg shadow-main/20"
                          >
                            <Chat fontSize="small" />
                            فتح المحادثة
                          </button>
                          {/* Deferred Payment Button */}
                          {isBuyer &&
                            (order.paymentType === "deferred_payment" || order.type === "deferred_payment") &&
                            order.status === "completed" &&
                            order.deferredPaymentStatus === "pending" && (
                              <button
                                onClick={() => navigate(`/deferred-payment/${order.id}`)}
                                className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 transition-all transform hover:scale-[1.02] shadow-lg shadow-amber-600/20"
                              >
                                <Payment fontSize="small" />
                                سداد المبلغ
                              </button>
                            )}
                        </div>
                      </div>
                    </div>

                    {(order.status === "in_progress" ||
                      order.status === "paid") && (
                      <div className="h-1 bg-gradient-to-r from-main via-main-soft to-main animate-pulse" />
                    )}
                  </div>
                );
              })}
          </div>
        ) : (
          <div
            className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-200 animate-fade-up"
          >
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="text-gray-400" style={{ fontSize: 40 }} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              لا توجد طلبات في هذه القائمة
            </h3>
            <p className="text-gray-500 mb-6 max-w-sm mx-auto">
              {activeTab === "in_progress"
                ? "ليس لديك طلبات قيد التنفيذ حالياً"
                : activeTab === "completed"
                  ? "لم تكتمل أي طلبات بعد"
                  : "لا توجد طلبات ملغية"}
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-main text-white rounded-xl font-bold hover:bg-main-muted transition-colors shadow-md shadow-main/20"
            >
              تصفح الخدمات
              <ArrowForward fontSize="small" className="rotate-180" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
