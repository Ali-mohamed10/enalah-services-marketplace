import React, { useState, useEffect } from "react";
import {
  CheckCircle,
  Cancel,
  HourglassEmpty,
  Block,
  ReportProblem,
} from "@mui/icons-material";
import {
  markOrderAsCompleted,
  cancelOrderBySeller,
  cancelOrderByBuyer,
  createProblemReport,
  hasOrderPendingReport,
} from "../../services/firebaseService";
import { toast } from "react-toastify";
import ReportIssueModal from "./ReportIssueModal";

/**
 * ChatOrderActions Component
 * Displays action buttons based on order status and user role
 *
 * For Buyers:
 * - "Mark as Received" button when order is in_progress
 *
 * Uses Firebase Firestore directly (no Node.js backend)
 */
const ChatOrderActions = ({ order, chatId, currentUserId, onStatusChange }) => {
  const [loading, setLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [hasPendingReport, setHasPendingReport] = useState(false);

  // Check if current user is the buyer or seller
  const isBuyer = currentUserId === order?.buyerId;
  const isSeller = currentUserId === order?.sellerId;

  // Check if order already has a pending report
  useEffect(() => {
    if (!order?.id || !isSeller) return;

    const checkPendingReport = async () => {
      const hasReport = await hasOrderPendingReport(order.id);
      setHasPendingReport(hasReport);
    };

    checkPendingReport();
  }, [order?.id, isSeller]);

  // Don't render if no order or user is not involved
  if (!order || (!isBuyer && !isSeller)) {
    return null;
  }

  // Don't render if order is not in a cancellable state
  const cancellableStatuses = ["in_progress", "paid"];
  const showCancelButton =
    cancellableStatuses.includes(order.status) &&
    order.status !== "cancelled" &&
    order.status !== "cancelled_by_admin" &&
    order.status !== "completed" &&
    order.status !== "completed_by_admin";

  // Show buyer actions (confirm delivery) only for buyers when order is in_progress
  const showBuyerActions =
    isBuyer &&
    (order.status === "in_progress" || order.status === "paid") &&
    !confirmed;

  // If already confirmed in this session
  if (confirmed && isBuyer) {
    return (
      <div
        className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-5 text-center animate-fade-up"
      >
        <div
          className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 animate-modal-in"
        >
          <CheckCircle className="text-green-600 text-4xl" />
        </div>
        <p className="text-green-800 font-bold text-lg mb-1">
          تم تأكيد استلام الخدمة
        </p>
        <p className="text-green-600 text-sm">تم تحويل المبلغ للبائع بنجاح</p>
      </div>
    );
  }

  /**
   * Handle confirmation of delivery
   * Updates order status and credits seller balance using Firestore
   */
  const handleConfirmDelivery = async () => {
    if (loading) return;

    setLoading(true);
    try {
      // Use the Firebase service function
      await markOrderAsCompleted(order.id, chatId);

      setConfirmed(true);
      toast.success("تم تأكيد استلام الخدمة بنجاح! 🎉");

      // Rating modal will be shown automatically by ChatPage when order status becomes "completed"

      // Notify parent component
      if (onStatusChange) {
        onStatusChange();
      }
    } catch (error) {
      console.error("Error confirming delivery:", error);
      toast.error(error.message || "حدث خطأ أثناء تأكيد الاستلام");
    } finally {
      setLoading(false);
      setShowConfirmDialog(false);
    }
  };

  /**
   * Handle order cancellation
   * Different logic for buyer vs seller
   */
  const handleCancelOrder = async () => {
    if (loading) return;

    setLoading(true);
    try {
      if (isSeller) {
        // Seller cancellation: auto refund buyer
        await cancelOrderBySeller(order.id, chatId);
        toast.success(
          "تم إلغاء الطلب بنجاح. تم استرداد المبلغ للمشتري تلقائياً.",
        );
      } else if (isBuyer) {
        // Buyer cancellation: create admin notification
        await cancelOrderByBuyer(order.id, chatId);
        toast.success(
          "تم طلب إلغاء الطلب. جاري مراجعة الطلب من قبل الإدارة...",
        );
      }

      // Notify parent component
      if (onStatusChange) {
        onStatusChange();
      }
    } catch (error) {
      console.error("Error cancelling order:", error);
      toast.error(error.message || "حدث خطأ أثناء إلغاء الطلب");
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle reporting an issue (seller only)
   * Creates a problem report for admin review
   */
  const handleReportIssue = async () => {
    if (reportLoading) return;

    setReportLoading(true);
    try {
      await createProblemReport({
        orderId: order.id,
        serviceId: order.serviceId,
        sellerId: order.sellerId,
        buyerId: order.buyerId,
      });

      setHasPendingReport(true);
      setShowReportModal(false);
      toast.success("تم إرسال البلاغ بنجاح. ستقوم الإدارة بالتحقيق.");
    } catch (error) {
      console.error("Error reporting issue:", error);
      toast.error(error.message || "حدث خطأ أثناء إرسال البلاغ");
    } finally {
      setReportLoading(false);
    }
  };

  // Show if seller can report (order is in active state and no pending report)
  const canReport =
    isSeller &&
    !hasPendingReport &&
    (order.status === "in_progress" || order.status === "paid");

  return (
    <>
      {/* Buyer Actions: Confirm Delivery */}
      {showBuyerActions && (
        <div
          className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-5 animate-fade-up"
        >
          {/* Order Status Indicator */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-main-soft rounded-full flex items-center justify-center">
                <HourglassEmpty
                  className="text-main text-lg animate-spin"
                  style={{ animationDuration: "3s" }}
                />
              </div>
              <div>
                <p className="text-sm text-gray-500">حالة الطلب</p>
                <p className="font-bold text-main">جاري التنفيذ</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">المبلغ</p>
              <p className="font-bold text-green-600">{order.amount} ريال</p>
              {order.taxAmount > 0 && (
                <div className="mt-1">
                  <p className="text-xs text-blue-600">
                    + ضريبة (15%): {order.taxAmount.toFixed(2)} ريال
                  </p>
                  <p className="text-sm font-bold text-gray-800">
                    الإجمالي: {order.totalAmount.toFixed(2)} ريال
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-blue-100 pt-4">
            <p className="text-sm text-gray-700 mb-4 text-center leading-relaxed">
              هل استلمت الخدمة بشكل كامل ومرضي؟
              {order.taxAmount > 0 && (
                <span>
                  <br />
                  <span className="text-xs text-gray-500">
                    (المدفوع: {order.totalAmount.toFixed(2)} ريال شامل الضريبة)
                  </span>
                </span>
              )}
            </p>

            <button
              onClick={() => setShowConfirmDialog(true)}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl hover:from-green-600 hover:to-emerald-700 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-green-500/20 transform hover:scale-[1.02] mb-3"
            >
              {loading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  جاري التأكيد...
                </>
              ) : (
                <>
                  <CheckCircle fontSize="small" />
                  تأكيد استلام الخدمة
                </>
              )}
            </button>

            <p className="text-xs text-gray-400 mt-3 text-center">
              💡 قم بالتأكيد فقط بعد استلام الخدمة كاملة
            </p>
          </div>
        </div>
      )}

      {/* Cancel Order Button (Both Buyer and Seller) */}
      {showCancelButton && (
        <div
          className={`${
            showBuyerActions ? "mt-3" : ""
          } bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-2xl p-5 animate-fade-up`}
        >
          <div className="text-center">
            <p className="text-sm text-gray-700 mb-3">
              {isSeller
                ? "يمكنك إلغاء هذا الطلب. سيتم استرداد المبلغ للمشتري تلقائياً."
                : "يمكنك طلب إلغاء هذا الطلب. سيتم مراجعته من قبل الإدارة."}
            </p>
            <button
              onClick={handleCancelOrder}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-red-500 to-orange-600 text-white font-bold rounded-xl hover:from-red-600 hover:to-orange-700 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-red-500/20 transform hover:scale-[1.02]"
            >
              {loading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  جاري المعالجة...
                </>
              ) : (
                <>
                  <Block fontSize="small" />
                  إلغاء الخدمة
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Report Issue Button (Seller Only) */}
      {canReport && (
        <div
          className={`${
            showCancelButton ? "mt-3" : ""
          } bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-2xl p-5 animate-fade-up`}
        >
          <div className="text-center">
            <p className="text-sm text-gray-700 mb-3">
              هل تواجه مشكلة مع المشتري؟ يمكنك الإبلاغ للإدارة.
            </p>
            <button
              onClick={() => setShowReportModal(true)}
              disabled={loading || reportLoading}
              className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-600 text-white font-bold rounded-xl hover:from-orange-600 hover:to-amber-700 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 transform hover:scale-[1.02]"
            >
              <ReportProblem fontSize="small" />
              الإبلاغ عن مشكلة
            </button>
          </div>
        </div>
      )}

      {/* Pending Report Status (Seller Only) */}
      {isSeller && hasPendingReport && (
        <div
          className="mt-3 bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-2xl p-5 text-center animate-fade-up"
        >
          <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <ReportProblem className="text-orange-600 text-2xl" />
          </div>
          <p className="text-orange-800 font-bold text-sm mb-1">
            تم إرسال البلاغ للإدارة
          </p>
          <p className="text-orange-600 text-xs">
            جاري مراجعة المحادثة واتخاذ الإجراء المناسب
          </p>
        </div>
      )}

      {/* Awaiting Admin Review Status */}
      {order.status === "awaiting_admin_review" && (
        <div
          className="bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200 rounded-2xl p-5 text-center animate-fade-up"
        >
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <HourglassEmpty className="text-yellow-600 text-4xl" />
          </div>
          <p className="text-yellow-800 font-bold text-lg mb-1">
            جاري مراجعة طلب الإلغاء
          </p>
          <p className="text-yellow-600 text-sm">
            تم إرسال طلب الإلغاء للإدارة. سيتم مراجعته قريباً.
          </p>
        </div>
      )}

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 animate-fade-in"
          onClick={() => !loading && setShowConfirmDialog(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-modal-in"
            dir="rtl"
          >
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="text-blue-600 text-4xl" />
            </div>

            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
              تأكيد استلام الخدمة
            </h3>

            <p className="text-gray-600 text-center mb-6">
              هل أنت متأكد من استلام الخدمة؟
              <br />
              {order.taxAmount > 0 && (
                <span>
                  <br />
                  (المدفوع: {order.totalAmount.toFixed(2)} ريال شامل الضريبة)
                </span>
              )}
            </p>

            <div className="space-y-3">
              <button
                onClick={handleConfirmDelivery}
                disabled={loading}
                className="w-full py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    جاري التأكيد...
                  </>
                ) : (
                  <>
                    <CheckCircle fontSize="small" />
                    نعم، تأكيد الاستلام
                  </>
                )}
              </button>

              <button
                onClick={() => setShowConfirmDialog(false)}
                disabled={loading}
                className="w-full py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Cancel fontSize="small" />
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Issue Modal */}
      <ReportIssueModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        onConfirm={handleReportIssue}
        loading={reportLoading}
      />
    </>
  );
};

export default ChatOrderActions;
