import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { subscribeToSellerIncomingOrders } from "../../services/firebaseService";
import {
  Inbox,
  Chat,
  Person,
  AttachMoney,
  AccessTime,
  NotificationsActive,
  ArrowForward,
  Store,
} from "@mui/icons-material";
import SEO from "../../Components/SEO/SEO";
import { formatRelativeTime } from "../../utils/dateUtils";

/**
 * SellerIncomingOrders Component
 * Real-time display of incoming orders for sellers
 * Shows orders with status "in_progress"
 */
const SellerIncomingOrders = () => {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth/signin");
      return;
    }

    // Subscribe to real-time incoming orders
    const unsubscribe = subscribeToSellerIncomingOrders(
      user.uid,
      (incomingOrders) => {
        setOrders(incomingOrders);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [user, authLoading, navigate]);

  // Navigate to chat
  const handleOpenChat = (order) => {
    if (order.chatId) {
      navigate(`/chat/${order.chatId}`);
    }
  };

  if (authLoading) return null;

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50/30 py-8 px-4 sm:px-6 lg:px-8"
      dir="rtl"
    >
      <SEO
        title="الطلبات الواردة | منصة إنالة"
        description="الطلبات الواردة المنتظرة للتنفيذ في منصة إنالة."
        noIndex={true}
      />
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-100 rounded-xl relative">
              <Inbox className="text-orange-600 text-3xl" />
              {orders.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-pulse">
                  {orders.length}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                الطلبات الواردة
              </h1>
              <p className="text-gray-500 text-sm mt-1">طلبات تنتظر تنفيذها</p>
            </div>
          </div>

          <Link
            to="/orders"
            className="flex items-center gap-2 text-main hover:text-main-muted font-medium"
          >
            جميع الطلبات
            <ArrowForward fontSize="small" className="rotate-180" />
          </Link>
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white h-32 rounded-2xl animate-pulse border border-gray-100"
              />
            ))}
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order, index) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-all group animate-fade-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {/* New Order Badge */}
                <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white px-4 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <NotificationsActive
                      fontSize="small"
                      className="animate-bounce"
                    />
                    <span className="font-bold text-sm">طلب جديد!</span>
                  </div>
                  <span className="text-xs text-orange-100">
                    {formatRelativeTime(order.createdAt)}
                  </span>
                </div>

                <div className="p-5">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Buyer Info */}
                    <div className="flex items-center gap-3 shrink-0">
                      {order.buyerInfo?.profileImageBase64 ? (
                        <img
                          src={order.buyerInfo.profileImageBase64}
                          loading="lazy"
                          alt={order.buyerInfo.fullName}
                          className="w-14 h-14 rounded-full object-cover border-2 border-orange-100"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center">
                          <Person className="text-orange-400 text-2xl" />
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-500">طالب الخدمة</p>
                        <p className="font-bold text-gray-900">
                          {order.buyerInfo?.fullName || "مستخدم"}
                        </p>
                      </div>
                    </div>

                    {/* Divider */}
                    <div className="hidden sm:block w-px bg-gray-200 self-stretch" />

                    {/* Order Details */}
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-900 mb-2">
                        {order.serviceInfo?.title ||
                          order.serviceTitle ||
                          "خدمة"}
                      </h3>
                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <div className="flex items-center gap-1.5 text-green-600 font-bold">
                          <AttachMoney fontSize="small" />
                          {order.amount} ريال
                        </div>
                        {order.taxAmount > 0 && (
                          <div className="flex items-center gap-1.5 text-main text-xs">
                            <span>
                              شامل ضريبة {order.taxAmount.toFixed(2)} ريال
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 text-gray-500">
                          <AccessTime fontSize="small" />
                          جاري التنفيذ
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="flex items-center">
                      <button
                        onClick={() => handleOpenChat(order)}
                        className="flex items-center gap-2 px-5 py-3 bg-main text-white rounded-xl font-bold hover:bg-main-muted transition-all transform hover:scale-[1.02] shadow-lg shadow-main/20 group-hover:shadow-xl"
                      >
                        <Chat fontSize="small" />
                        فتح المحادثة
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottom Progress */}
                <div className="h-1 bg-gradient-to-r from-orange-400 via-amber-400 to-orange-400 animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-200 animate-fade-up">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Store className="text-gray-400" style={{ fontSize: 40 }} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              لا توجد طلبات واردة
            </h3>
            <p className="text-gray-500 mb-6 max-w-sm mx-auto">
              عندما يقوم أحد طالبي الخدمة بشراء خدمتك، ستظهر الطلبات هنا
            </p>
            <Link
              to="/service/create"
              className="inline-flex items-center gap-2 px-6 py-3 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors"
            >
              إنشاء خدمة جديدة
            </Link>
          </div>
        )}

        {/* Quick Stats */}
        {orders.length > 0 && (
          <div className="mt-8 bg-gradient-to-r from-orange-500 to-amber-500 rounded-2xl p-6 text-white animate-fade-up">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm mb-1">
                  إجمالي الطلبات النشطة
                </p>
                <p className="text-3xl font-bold">{orders.length} طلب</p>
              </div>
              <div className="text-right">
                <p className="text-orange-100 text-sm mb-1">القيمة الإجمالية</p>
                <p className="text-3xl font-bold">
                  {orders.reduce(
                    (sum, o) => sum + (parseFloat(o.amount) || 0),
                    0,
                  )}{" "}
                  ريال
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SellerIncomingOrders;
