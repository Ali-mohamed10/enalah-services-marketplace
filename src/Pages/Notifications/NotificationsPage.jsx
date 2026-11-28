import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Notifications,
  ArrowBack,
  CheckCircle,
  AccountBalance,
  ShoppingCart,
  AdminPanelSettings,
  FiberManualRecord,
  Schedule,
  Payment,
  Visibility,
} from "@mui/icons-material";
import { useNotifications } from "../../hooks/useNotifications";
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../services/firebaseService";
import { formatRelativeTime } from "../../utils/dateUtils";
import { toast } from "../../utils/toast";
import SEO from "../../Components/SEO/SEO";

/**
 * NotificationsPage Component
 * Displays all user notifications with unread indicators
 * - Shows blue dot for unread notifications
 * - Click to mark as read
 * - Sort by newest
 */
const NotificationsPage = () => {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { notifications } = useNotifications(user?.uid);
  const [markingAsRead, setMarkingAsRead] = useState(null);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate("/auth/signin");
        return;
      }
    }
  }, [user, authLoading, navigate]);

  // Mark all as read when opening page
  useEffect(() => {
    if (user && notifications.length > 0) {
      const hasUnread = notifications.some((n) => !n.read);
      if (hasUnread) {
        markAllNotificationsAsRead(user.uid).catch((err) =>
          console.error("Auto-mark updated failed", err),
        );
      }
    }
  }, [user, notifications]);

  if (authLoading) return null;

  // Format date
  const formatDate = (timestamp) => {
    return formatRelativeTime(timestamp, "غير محدد");
  };

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount) return "0";
    return new Intl.NumberFormat("ar-EG", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Get notification icon based on type
  const getNotificationIcon = (type) => {
    switch (type) {
      case "payout":
        return <AccountBalance className="text-main" />;
      case "order":
        return <ShoppingCart className="text-green-600" />;
      case "admin":
        return <AdminPanelSettings className="text-purple-600" />;
      case "deferred_payment_due":
        return <Schedule className="text-amber-600" />;
      case "service_view":
        return <Visibility className="text-blue-500" />;
      default:
        return <Notifications className="text-gray-600" />;
    }
  };

  // Handle mark as read
  const handleMarkAsRead = async (notificationId) => {
    if (markingAsRead === notificationId) return;

    setMarkingAsRead(notificationId);
    try {
      await markNotificationAsRead(notificationId);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      toast.error("حدث خطأ أثناء تحديث الإشعار");
    } finally {
      setMarkingAsRead(null);
    }
  };

  // Handle mark all as read
  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead(user.uid);
      toast.success("تم تحديد جميع الإشعارات كمقروءة");
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      toast.error("حدث خطأ أثناء تحديث الإشعارات");
    }
  };

  const unreadCount = notifications.filter(
    (n) => n.read === false || !n.read,
  ).length;

  return (
    <div
      className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8"
      dir="rtl"
    >
      <SEO 
        title="الإشعارات | منصة إنالة"
        description="مركز التنبيهات والإشعارات الخاصة بحسابك في منصة إنالة."
        noIndex={true}
      />
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
            >
              <ArrowBack fontSize="small" />
              <span>رجوع</span>
            </button>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <Notifications className="text-main" />
              الإشعارات
            </h1>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="px-4 py-2 bg-main hover:bg-main-muted text-white font-medium rounded-lg transition-colors flex items-center gap-2 shadow-md shadow-main/20"
            >
              <CheckCircle fontSize="small" />
              تحديد الكل كمقروء
            </button>
          )}
        </div>

        {/* Notifications List */}
        <div
          className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden animate-fade-up"
        >
          {notifications.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Notifications
                  className="text-gray-400"
                  style={{ fontSize: 40 }}
                />
              </div>
              <h3 className="text-lg font-bold text-gray-800 mb-2">
                لا توجد إشعارات
              </h3>
              <p className="text-gray-500">
                سيظهر هنا جميع الإشعارات الخاصة بك
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {notifications.map((notification, index) => {
                const isUnread =
                  notification.read === false || !notification.read;

                return (
                  <div
                    key={notification.id}
                    className={`p-6 hover:bg-gray-50 transition-all duration-300 cursor-pointer ${
                      isUnread ? "bg-blue-50/30" : ""
                    }`}
                    style={{
                      animation: `slideInRight 0.3s ease-out ${index * 0.05}s both`,
                    }}
                    onClick={() => {
                      if (isUnread) {
                        handleMarkAsRead(notification.id);
                      }
                      if (notification.link) {
                        navigate(notification.link);
                      }
                    }}
                  >
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                        {getNotificationIcon(notification.type)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <p className="text-gray-900 font-medium mb-1">
                              {notification.message || "إشعار جديد"}
                            </p>
                            {notification.amount && (
                              <p className="text-sm text-gray-600 mb-1">
                                المبلغ: {formatCurrency(notification.amount)}{" "}
                                ريال
                              </p>
                            )}
                            <p className="text-xs text-gray-500 mb-1">
                              {formatDate(notification.createdAt)}
                            </p>

                            {notification.link && (
                              <div className="mt-2">
                                <span
                                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-main font-bold text-xs rounded-lg border border-blue-100/80 transition-colors shadow-2xs"
                                >
                                  زيارة الملف الشخصي 👤
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Unread Indicator */}
                          {isUnread && (
                            <div className="flex-shrink-0">
                              <FiberManualRecord
                                className="text-main"
                                style={{ fontSize: 12 }}
                              />
                            </div>
                          )}

                          {/* Read Indicator */}
                          {!isUnread && !notification.requiresAction && (
                            <div className="flex-shrink-0">
                              <CheckCircle
                                className="text-green-500"
                                style={{ fontSize: 20 }}
                              />
                            </div>
                          )}
                        </div>

                        {/* Deferred Payment Action Button */}
                        {notification.type === "deferred_payment_due" &&
                          notification.requiresAction && (
                            <div className="mt-3 pt-3 border-t border-amber-100">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">
                                  يحتاج إجراء
                                </span>
                                <span className="text-xs text-gray-500">
                                  المبلغ: {formatCurrency(notification.deferredAmount)} ريال
                                </span>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(
                                    `/deferred-payment/${notification.orderId}`,
                                  );
                                }}
                                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                              >
                                <Payment fontSize="small" />
                                اذهب للدفع
                              </button>
                            </div>
                          )}

                        {/* Resolved Deferred Payment */}
                        {notification.type === "deferred_payment_due" &&
                          !notification.requiresAction && (
                            <div className="mt-3 pt-3 border-t border-green-100">
                              <div className="flex items-center gap-2">
                                <CheckCircle
                                  className="text-green-500"
                                  style={{ fontSize: 16 }}
                                />
                                <span className="text-xs text-green-600 font-medium">
                                  تم السداد بنجاح
                                </span>
                              </div>
                            </div>
                          )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Summary */}
        {notifications.length > 0 && (
          <div
            className="mt-6 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200 animate-fade-in"
            style={{ animationDelay: "0.2s" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">إجمالي الإشعارات</p>
                <p className="text-2xl font-bold text-gray-900">
                  {notifications.length}
                </p>
              </div>
              <div className="text-left">
                <p className="text-sm text-gray-600 mb-1">غير المقروءة</p>
                <p className="text-2xl font-bold text-main">
                  {unreadCount}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
