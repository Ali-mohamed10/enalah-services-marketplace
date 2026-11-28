import { useState, useEffect, lazy, Suspense, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabaseClient";
import {
  subscribeToAdminNotifications,
  adminReleaseToBuyer,
  adminReleaseToSeller,
  fetchOrder,
  markAdminGeneralNotificationsAsRead,
  approveWithdrawRequest,
  subscribeToAllWithdrawRequestsAdmin,
  subscribeToPendingDeferredPayments,
  approveDeferredPaymentDocument,
} from "../../services/firebaseService";
import { batchGetUsers } from "../../utils/userCache";
import { isAdmin } from "../../utils/adminUtils";
import { formatDateTime } from "../../utils/dateUtils";
import Loader from "../../Components/Loader";
import { toast } from "react-toastify";
import {
  ShoppingBag,
  Person,
  AttachMoney,
  CheckCircle,
  Cancel,
  Chat,
  AccountBalance,
  ContentCopy,
  Receipt,
  Download,
} from "@mui/icons-material";
import { getDisplayOrderNumber } from "../../utils/getDisplayOrderNumber";

// Lazy load heavy sub-components
const AdminProblemReportsPage = lazy(() => import("./AdminProblemReportsPage"));
const AdminVerification = lazy(() => import("./AdminVerification"));

const CardSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-lg p-6 animate-pulse border border-gray-100 mb-4">
    <div className="flex items-center gap-3 mb-4">
      <div className="w-12 h-12 bg-gray-200 rounded-full" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-1/4" />
        <div className="h-3 bg-gray-200 rounded w-1/6" />
      </div>
    </div>
    <div className="h-16 bg-gray-100 rounded-xl mb-4" />
    <div className="flex gap-3">
      <div className="h-10 bg-gray-200 rounded-xl w-32" />
      <div className="h-10 bg-gray-200 rounded-xl flex-1" />
      <div className="h-10 bg-gray-200 rounded-xl flex-1" />
    </div>
  </div>
);

/**
 * Admin Notifications Page — PERFORMANCE OPTIMIZED
 * Displays pending cancellation requests for admin review
 */
const AdminNotificationsPage = () => {
  const { userData, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [withdrawRequests, setWithdrawRequests] = useState([]);
  const [deferredPayments, setDeferredPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "cancellations";
  const [activeTab, setActiveTab] = useState(initialTab);

  // Check admin access
  useEffect(() => {
    if (!authLoading) {
      if (!userData || !isAdmin(userData)) {
        navigate("/");
        return;
      }
      // Mark general notifications as read when visiting this page
      markAdminGeneralNotificationsAsRead();
    }
  }, [userData, authLoading, navigate]);

  // Subscribe to admin notifications
  useEffect(() => {
    if (!isAdmin(userData)) return;

    const unsubscribe = subscribeToAdminNotifications(async (notifs) => {
      try {
        const userIds = new Set();
        notifs.forEach((n) => {
          if (n.buyerId) userIds.add(n.buyerId);
          if (n.sellerId) userIds.add(n.sellerId);
        });

        const [usersMap, ordersList] = await Promise.all([
          batchGetUsers(Array.from(userIds)),
          Promise.all(notifs.map((n) => fetchOrder(n.orderId).catch(() => null))),
        ]);

        const enrichedNotifs = notifs.map((notif, index) => ({
          ...notif,
          order: ordersList[index],
          buyer: usersMap[notif.buyerId] || null,
          seller: usersMap[notif.sellerId] || null,
        }));

        setNotifications(enrichedNotifs);
      } catch (error) {
        console.error("Error fetching notification data:", error);
        setNotifications(notifs);
      } finally {
        setLoading(false);
      }
    });

    const unsubscribeWithdrawals = subscribeToAllWithdrawRequestsAdmin(
      (requests) => {
        setWithdrawRequests(requests);
      },
    );

    const unsubscribeDeferred = subscribeToPendingDeferredPayments(
      (payments) => {
        setDeferredPayments(payments);
      },
    );

    return () => {
      unsubscribe();
      unsubscribeWithdrawals();
      unsubscribeDeferred();
    };
  }, [userData]);

  const [pendingVerificationsCount, setPendingVerificationsCount] = useState(0);

  // Fetch & listen to pending verification requests count
  useEffect(() => {
    if (!isAdmin(userData)) return;

    const fetchPendingCount = async () => {
      try {
        const { count, error } = await supabase
          .from("identity_verification_requests")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending");
        if (!error && count !== null) {
          setPendingVerificationsCount(count);
        }
      } catch (err) {
        console.error("Error fetching pending verifications count:", err);
      }
    };

    fetchPendingCount();

    const channel = supabase
      .channel("admin-verification-counter")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "identity_verification_requests",
        },
        () => {
          fetchPendingCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userData]);

  // Memoize counts and requests to prevent redundant computations on render
  const pendingWithdrawRequests = useMemo(() => {
    return withdrawRequests.filter((r) => r.status === "pending");
  }, [withdrawRequests]);

  const approvedWithdrawRequests = useMemo(() => {
    return withdrawRequests.filter((r) => r.status === "approved");
  }, [withdrawRequests]);

  const handleReleaseToBuyer = async (notification) => {
    if (processingId) return;

    setProcessingId(notification.id);
    try {
      await adminReleaseToBuyer(
        notification.id,
        notification.orderId,
        notification.amount,
        notification.buyerId,
        notification.sellerId,
      );
      toast.success("تم استرداد المبلغ للمشتري بنجاح");
    } catch (error) {
      console.error("Error releasing to buyer:", error);
      toast.error(error.message || "حدث خطأ أثناء معالجة الطلب");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReleaseToSeller = async (notification) => {
    if (processingId) return;

    setProcessingId(notification.id);
    try {
      await adminReleaseToSeller(
        notification.id,
        notification.orderId,
        notification.amount,
        notification.sellerId,
        notification.buyerId,
      );
      toast.success("تم تحويل المبلغ للبائع بنجاح");
    } catch (error) {
      console.error("Error releasing to seller:", error);
      toast.error(error.message || "حدث خطأ أثناء معالجة الطلب");
    } finally {
      setProcessingId(null);
    }
  };

  const handleApproveWithdrawal = async (requestId) => {
    if (processingId) return;

    setProcessingId(requestId);
    try {
      await approveWithdrawRequest(requestId);
      toast.success("تم تحديث حالة السحب وخصم الرصيد بنجاح");
    } catch (error) {
      console.error("Error approving withdrawal:", error);
      toast.error(error.message || "حدث خطأ أثناء معالجة طلب السحب");
    } finally {
      setProcessingId(null);
    }
  };

  const handleApproveDeferredPayment = async (orderId) => {
    if (processingId) return;

    setProcessingId(orderId);
    try {
      await approveDeferredPaymentDocument(orderId);
      toast.success("تم تأكيد الدفع وإضافة الرصيد للبائع بنجاح");
    } catch (error) {
      console.error("Error approving deferred payment:", error);
      toast.error(error.message || "حدث خطأ أثناء تأكيد الدفع");
    } finally {
      setProcessingId(null);
    }
  };

  const handleViewChat = (orderId) => {
    navigate(`/admin/order/${orderId}`);
  };

  // Only block the entire screen if authenticating
  if (authLoading) {
    return <Loader />;
  }

  if (!userData || !isAdmin(userData)) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4" dir="rtl">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            مركز إشعارات الإدارة
          </h1>
          <p className="text-gray-600">
            مراجعة طلبات إلغاء الطلبات وطلبات سحب الرصيد
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-gray-200 pb-1 flex-wrap">
          <button
            onClick={() => setActiveTab("cancellations")}
            className={`pb-3 px-4 font-medium transition-colors relative ${
              activeTab === "cancellations"
                ? "text-main"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            طلبات الإلغاء
            {notifications.length > 0 && (
              <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full mr-2">
                {notifications.length}
              </span>
            )}
            {activeTab === "cancellations" && (
              <div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-main"
              />
            )}
          </button>

          <button
            onClick={() => setActiveTab("withdrawals_pending")}
            className={`pb-3 px-4 font-medium transition-colors relative ${
              activeTab === "withdrawals_pending"
                ? "text-main"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            سحب (قيد المراجعة)
            {pendingWithdrawRequests.length > 0 && (
              <span className="bg-orange-500 text-white text-[10px] px-1.5 py-0.5 rounded-full mr-2">
                {pendingWithdrawRequests.length}
              </span>
            )}
            {activeTab === "withdrawals_pending" && (
              <div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-main"
              />
            )}
          </button>

          <button
            onClick={() => setActiveTab("withdrawals_completed")}
            className={`pb-3 px-4 font-medium transition-colors relative ${
              activeTab === "withdrawals_completed"
                ? "text-main"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            سحب (تمت المراجعة)
            {approvedWithdrawRequests.length > 0 && (
              <span className="bg-green-600 text-white text-[10px] px-1.5 py-0.5 rounded-full mr-2">
                {approvedWithdrawRequests.length}
              </span>
            )}
            {activeTab === "withdrawals_completed" && (
              <div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-main"
              />
            )}
          </button>

          <button
            onClick={() => setActiveTab("deferred_payments")}
            className={`pb-3 px-4 font-medium transition-colors relative ${
              activeTab === "deferred_payments"
                ? "text-main"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            تحويلات الدفع المؤجل
            {deferredPayments.length > 0 && (
              <span className="bg-purple-600 text-white text-[10px] px-1.5 py-0.5 rounded-full mr-2">
                {deferredPayments.length}
              </span>
            )}
            {activeTab === "deferred_payments" && (
              <div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-main"
              />
            )}
          </button>

          <button
            onClick={() => setActiveTab("problem_reports")}
            className={`pb-3 px-4 font-medium transition-colors relative ${
              activeTab === "problem_reports"
                ? "text-main"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            بلاغات المشاكل
            {activeTab === "problem_reports" && (
              <div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-main"
              />
            )}
          </button>

          <button
            onClick={() => setActiveTab("verifications")}
            className={`pb-3 px-4 font-medium transition-colors relative ${
              activeTab === "verifications"
                ? "text-main"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            طلبات التوثيق
            {pendingVerificationsCount > 0 && (
              <span className="bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded-full mr-2">
                {pendingVerificationsCount}
              </span>
            )}
            {activeTab === "verifications" && (
              <div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-main"
              />
            )}
          </button>
        </div>

        {/* Tab Content Area */}
        {loading ? (
          <div className="space-y-4">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : activeTab === "cancellations" ? (
          // Cancellations Content
          notifications.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <ShoppingBag className="text-gray-300 text-6xl mx-auto mb-4" />
              <p className="text-gray-500 text-lg">
                لا توجد طلبات إلغاء قيد المراجعة
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="bg-white rounded-2xl shadow-lg p-6 animate-fade-up"
                >
                  <div className="flex items-start justify-between mb-4">
                     <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                          <ShoppingBag className="text-yellow-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">
                            طلب إلغاء الطلب #{getDisplayOrderNumber(notification.order || notification.orderId)}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {formatDateTime(notification.createdAt, {}, "تاريخ غير متاح")}
                          </p>
                        </div>
                      </div>

                      {/* Order Details */}
                      {notification.order && (
                        <div className="bg-gray-50 rounded-xl p-4 mb-4">
                          <p className="text-sm text-gray-600 mb-2">
                            <strong>عنوان الخدمة:</strong>{" "}
                            {notification.order.serviceTitle || "غير متاح"}
                          </p>
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-2">
                              <Person
                                className="text-blue-500"
                                fontSize="small"
                              />
                              <span className="text-gray-600">
                                المشتري:{" "}
                                {notification.buyer?.fullName || "غير متاح"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Person
                                className="text-green-500"
                                fontSize="small"
                              />
                              <span className="text-gray-600">
                                البائع:{" "}
                                {notification.seller?.fullName || "غير متاح"}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Amount */}
                      <div className="flex items-center gap-2 mb-4">
                        <AttachMoney className="text-green-600" />
                        <span className="text-xl font-bold text-green-600">
                          {notification.amount} ريال
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center flex-wrap gap-3 pt-4 border-t">
                    <button
                      onClick={() => handleViewChat(notification.orderId)}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-xl hover:bg-blue-200 transition-colors"
                    >
                      <Chat fontSize="small" />
                      عرض المحادثة
                    </button>

                    <button
                      onClick={() => handleReleaseToBuyer(notification)}
                      disabled={processingId === notification.id}
                      className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processingId === notification.id ? (
                        <>
                          <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          جاري المعالجة...
                        </>
                      ) : (
                        <>
                          <Cancel fontSize="small" />
                          استرداد للمشتري
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleReleaseToSeller(notification)}
                      disabled={processingId === notification.id}
                      className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processingId === notification.id ? (
                        <>
                          <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          جاري المعالجة...
                        </>
                      ) : (
                        <>
                          <CheckCircle fontSize="small" />
                          تحويل للبائع
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === "withdrawals_pending" || activeTab === "withdrawals_completed" ? (
          // Withdrawals Content
          <div className="space-y-4">
            {(activeTab === "withdrawals_pending" ? pendingWithdrawRequests : approvedWithdrawRequests).length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <AccountBalance className="text-gray-300 text-6xl mx-auto mb-4" />
                <p className="text-gray-500 text-lg">
                  {activeTab === "withdrawals_pending"
                    ? "لا توجد طلبات سحب قيد المراجعة"
                    : "لا توجد طلبات سحب منفذة"}
                </p>
              </div>
            ) : (
              (activeTab === "withdrawals_pending" ? pendingWithdrawRequests : approvedWithdrawRequests).map((request) => (
                  <div
                    key={request.id}
                    className="bg-white rounded-2xl shadow-lg p-6 animate-fade-up"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-12 h-12 bg-main-soft rounded-full flex items-center justify-center">
                            <AccountBalance className="text-main" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-gray-900">
                              طلب سحب رصيد #{request.id.substring(0, 8)}
                            </h3>
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                              <span>
                                {formatDateTime(request.createdAt, {}, "تاريخ غير متاح")}
                              </span>
                              •
                              <span className="text-main font-medium">
                                {request.email || "No Email"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl mb-4">
                          <div>
                            <p className="text-xs text-gray-500 mb-1">
                              الاسم الكامل (في البنك)
                            </p>
                            <p className="font-semibold">
                              {request.sellerBankInfo?.fullName}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">
                              المبلغ المطلوب
                            </p>
                            <p className="font-bold text-green-600 text-lg">
                              {request.amount} ريال
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">
                              اسم البنك
                            </p>
                            <p className="font-semibold">
                              {request.sellerBankInfo?.bankName}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">
                              رقم الحساب
                            </p>
                            <p className="font-mono text-gray-700">
                              {request.sellerBankInfo?.accountNumber || "-"}
                            </p>
                          </div>
                          <div className="md:col-span-2">
                            <p className="text-xs text-gray-500 mb-1">IBAN</p>
                            <div className="flex items-center gap-2">
                              <p className="font-mono text-gray-700 text-sm break-all">
                                {request.sellerBankInfo?.iban}
                              </p>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(
                                    request.sellerBankInfo?.iban,
                                  );
                                  toast.success("تم النسخ");
                                }}
                                className="text-gray-400 hover:text-main"
                              >
                                <ContentCopy fontSize="small" />
                              </button>
                            </div>
                          </div>
                          <div className="md:col-span-2">
                            <p className="text-xs text-gray-500 mb-1">
                              Swift Code
                            </p>
                            <p className="font-mono text-gray-700">
                              {request.sellerBankInfo?.swiftCode || "-"}
                            </p>
                          </div>
                          <div className="md:col-span-2">
                            <p className="text-xs text-gray-500 mb-1">
                              رقم الهاتف (واتساب)
                            </p>
                            <p className="font-semibold text-gray-700">
                              {request.sellerBankInfo?.phoneNumber || "-"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    {activeTab === "withdrawals_pending" && (
                      <div className="mt-4 pt-4 border-t flex flex-wrap gap-3">
                        <button
                          onClick={() => handleApproveWithdrawal(request.id)}
                          disabled={processingId === request.id}
                          className="flex-1 flex items-center justify-center gap-2 px-2 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {processingId === request.id ? (
                            <>
                              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              جاري المعالجة...
                            </>
                          ) : (
                            <>
                              <CheckCircle fontSize="small" />
                              تم ارسال المبلغ
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            toast.info("سيتم إضافة خيار الرفض قريباً");
                          }}
                          className="px-2 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors"
                        >
                          رفض الطلب
                        </button>
                      </div>
                    )}

                    {activeTab === "withdrawals_completed" && (
                      <div className="mt-4 pt-4 border-t flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-xl">
                        <CheckCircle fontSize="small" />
                        <span className="text-sm font-medium">
                          تم تحويل المبلغ بنجاح
                        </span>
                      </div>
                    )}
                  </div>
                ))
            )}
          </div>
        ) : activeTab === "deferred_payments" ? (
          // Deferred Payments Content
          deferredPayments.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <Receipt className="text-gray-300 text-6xl mx-auto mb-4" />
              <p className="text-gray-500 text-lg">
                لا توجد طلبات دفع مؤجل قيد المراجعة
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {deferredPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="bg-white rounded-2xl shadow-lg p-6 animate-fade-up"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                          <Receipt className="text-purple-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">
                            سداد خدمة: {payment.serviceTitle || "غير متاح"}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span>طلب #{payment.id.substring(0, 8)}</span>
                            •
                            <span>
                              {formatDateTime(payment.transferSubmittedAt, {}, "تاريخ غير متاح")}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gray-50 rounded-xl p-4 mb-4 flex flex-wrap gap-6 items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-500 mb-1">
                            المبلغ المطلوب سداده
                          </p>
                          <div className="flex items-center gap-2">
                            <AttachMoney className="text-green-600" />
                            <span className="text-xl font-bold text-green-600">
                              {Number(payment.deferredAmount || payment.amount).toFixed(2)} ريال
                            </span>
                          </div>
                        </div>

                        {payment.transferDocument && (
                          <div>
                            <p className="text-xs text-gray-500 mb-1">
                              المستند المرفق
                            </p>
                            <a
                              href={payment.transferDocument}
                              download={payment.transferDocumentName || "receipt"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                            >
                              <Download fontSize="small" />
                              عرض الإيصال
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center flex-wrap gap-3 pt-4 border-t">
                    <button
                      onClick={() => handleViewChat(payment.id)}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors"
                    >
                      <Chat fontSize="small" />
                      عرض الطلب
                    </button>

                    <button
                      onClick={() => handleApproveDeferredPayment(payment.id)}
                      disabled={processingId === payment.id}
                      className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processingId === payment.id ? (
                        <>
                          <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          جاري المعالجة...
                        </>
                      ) : (
                        <>
                          <CheckCircle fontSize="small" />
                          تأكيد استلام المبلغ وإضافة الرصيد
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === "problem_reports" ? (
          <Suspense fallback={<CardSkeleton />}>
            <AdminProblemReportsPage />
          </Suspense>
        ) : activeTab === "verifications" ? (
          <Suspense fallback={<CardSkeleton />}>
            <AdminVerification />
          </Suspense>
        ) : null}
      </div>
    </div>
  );
};

export default AdminNotificationsPage;

