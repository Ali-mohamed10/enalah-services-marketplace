import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  subscribeToProblemReports,
  markReportAsReviewed,
  adminReleaseToBuyer,
  adminReleaseToSeller,
} from "../../services/firebaseService";
import { isAdmin } from "../../utils/adminUtils";
import Loader from "../../Components/Loader";
import { toast } from "react-toastify";
import { formatDateTime } from "../../utils/dateUtils";
import {
  ReportProblem,
  Person,
  Store,
  AttachMoney,
  CheckCircle,
  Chat,
  CalendarToday,
  ShoppingBag,
  Notes,
  Cancel,
  AccountBalanceWallet,
} from "@mui/icons-material";
import { getDisplayOrderNumber } from "../../utils/getDisplayOrderNumber";

/**
 * AdminProblemReportsPage Component
 * Displays problem reports submitted by sellers for admin review
 */
const AdminProblemReportsPage = () => {
  const { userData, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [activeTab, setActiveTab] = useState("pending");
  const [notesModal, setNotesModal] = useState({ open: false, reportId: null });
  const [adminNotes, setAdminNotes] = useState("");
  // Modal for money decision (release to buyer or seller)
  const [decisionModal, setDecisionModal] = useState({
    open: false,
    report: null,
    action: null, // "buyer" or "seller"
  });

  // Check admin access
  useEffect(() => {
    if (!authLoading) {
      if (!userData || !isAdmin(userData)) {
        navigate("/");
        return;
      }
    }
  }, [userData, authLoading, navigate]);

  // Subscribe to problem reports
  useEffect(() => {
    if (!isAdmin(userData)) return;

    const unsubscribe = subscribeToProblemReports((fetchedReports) => {
      setReports(fetchedReports);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userData]);

  // Filter reports based on active tab
  const filteredReports = reports.filter((report) => {
    if (activeTab === "pending") {
      return report.status === "pending";
    }
    return report.status === "reviewed";
  });

  // Format date
  const formatDate = (timestamp) => {
    return formatDateTime(timestamp, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }, "غير متاح");
  };

  // Handle marking report as reviewed
  const handleMarkAsReviewed = async (reportId) => {
    if (processingId) return;

    setProcessingId(reportId);
    try {
      await markReportAsReviewed(reportId, adminNotes);
      toast.success("تم تحديث حالة البلاغ بنجاح");
      setNotesModal({ open: false, reportId: null });
      setAdminNotes("");
    } catch (error) {
      console.error("Error marking report as reviewed:", error);
      toast.error(error.message || "حدث خطأ أثناء تحديث البلاغ");
    } finally {
      setProcessingId(null);
    }
  };

  // Open decision modal (release to buyer or seller)
  const openDecisionModal = (report, action) => {
    setDecisionModal({ open: true, report, action });
    setAdminNotes("");
  };

  // Close decision modal
  const closeDecisionModal = () => {
    setDecisionModal({ open: false, report: null, action: null });
    setAdminNotes("");
  };

  // Handle releasing money to buyer (refund)
  const handleReleaseToBuyer = async () => {
    const { report } = decisionModal;
    if (!report || processingId) return;

    setProcessingId(report.id);
    try {
      // Use null for notification ID since we're handling a problem report, not an admin notification
      await adminReleaseToBuyer(
        null,
        report.orderId,
        parseFloat(report.order?.amount || 0),
        report.buyerId,
        report.sellerId
      );
      // Mark the report as reviewed with notes
      await markReportAsReviewed(
        report.id,
        `تم استرداد المبلغ للمشتري. ${adminNotes}`
      );
      toast.success("تم استرداد المبلغ للمشتري بنجاح");
      closeDecisionModal();
    } catch (error) {
      console.error("Error releasing to buyer:", error);
      toast.error(error.message || "حدث خطأ أثناء استرداد المبلغ");
    } finally {
      setProcessingId(null);
    }
  };

  // Handle releasing money to seller
  const handleReleaseToSeller = async () => {
    const { report } = decisionModal;
    if (!report || processingId) return;

    setProcessingId(report.id);
    try {
      // Use null for notification ID since we're handling a problem report, not an admin notification
      await adminReleaseToSeller(
        null,
        report.orderId,
        parseFloat(report.order?.amount || 0),
        report.sellerId,
        report.buyerId
      );
      // Mark the report as reviewed with notes
      await markReportAsReviewed(
        report.id,
        `تم تحويل المبلغ للبائع. ${adminNotes}`
      );
      toast.success("تم تحويل المبلغ للبائع بنجاح");
      closeDecisionModal();
    } catch (error) {
      console.error("Error releasing to seller:", error);
      toast.error(error.message || "حدث خطأ أثناء تحويل المبلغ");
    } finally {
      setProcessingId(null);
    }
  };

  // Handle viewing order chat
  const handleViewChat = (orderId) => {
    navigate(`/admin/order/${orderId}`);
  };

  // Open notes modal
  const openNotesModal = (reportId) => {
    setNotesModal({ open: true, reportId });
    setAdminNotes("");
  };

  // Close notes modal
  const closeNotesModal = () => {
    setNotesModal({ open: false, reportId: null });
    setAdminNotes("");
  };

  if (authLoading || loading) {
    return <Loader />;
  }

  if (!isAdmin(userData)) {
    return null;
  }

  const pendingCount = reports.filter((r) => r.status === "pending").length;
  const reviewedCount = reports.filter((r) => r.status === "reviewed").length;

  return (
    <div dir="rtl">
      <div className="max-w-6xl mx-auto my-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-100 rounded-xl">
              <ReportProblem className="text-orange-600 text-3xl" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                بلاغات المشاكل
              </h1>
              <p className="text-gray-600">
                مراجعة البلاغات المقدمة من البائعين
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-1.5 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("pending")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold transition-all ${
                activeTab === "pending"
                  ? "bg-orange-600 text-white shadow-lg shadow-orange-600/20"
                  : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              <ReportProblem fontSize="small" />
              قيد المراجعة
              {pendingCount > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    activeTab === "pending"
                      ? "bg-white/20 text-white"
                      : "bg-orange-100 text-orange-600"
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("reviewed")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold transition-all ${
                activeTab === "reviewed"
                  ? "bg-green-600 text-white shadow-lg shadow-green-600/20"
                  : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              <CheckCircle fontSize="small" />
              تمت المراجعة
              {reviewedCount > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    activeTab === "reviewed"
                      ? "bg-white/20 text-white"
                      : "bg-green-100 text-green-600"
                  }`}
                >
                  {reviewedCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Reports List */}
        {filteredReports.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <ReportProblem className="text-gray-300 text-6xl mx-auto mb-4" />
            <p className="text-gray-500 text-lg">
              {activeTab === "pending"
                ? "لا توجد بلاغات قيد المراجعة"
                : "لا توجد بلاغات تمت مراجعتها"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              {filteredReports.map((report) => (
                <div
                  key={report.id}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden animate-fade-up"
                >
                  <div className="p-6">
                    {/* Header Row */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-12 h-12 rounded-full flex items-center justify-center ${
                            report.status === "pending"
                              ? "bg-orange-100"
                              : "bg-green-100"
                          }`}
                        >
                          {report.status === "pending" ? (
                            <ReportProblem className="text-orange-600" />
                          ) : (
                            <CheckCircle className="text-green-600" />
                          )}
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">
                            بلاغ #{report.id.slice(0, 8)}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <CalendarToday fontSize="small" />
                            {formatDate(report.createdAt)}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-bold ${
                          report.status === "pending"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {report.status === "pending"
                          ? "قيد المراجعة"
                          : "تمت المراجعة"}
                      </span>
                    </div>

                    {/* Order Details */}
                    <div className="bg-gray-50 rounded-xl p-4 mb-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Seller Info */}
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                            <Store
                              className="text-orange-600"
                              fontSize="small"
                            />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">
                              مقدم الخدمة (المُبلّغ)
                            </p>
                            <p className="font-bold text-gray-900">
                              {report.seller?.fullName || "غير متاح"}
                            </p>
                            {report.seller?.email && (
                              <p className="text-xs text-gray-500">
                                {report.seller.email}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Buyer Info */}
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <Person
                              className="text-blue-600"
                              fontSize="small"
                            />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">طالب الخدمة</p>
                            <p className="font-bold text-gray-900">
                              {report.buyer?.fullName || "غير متاح"}
                            </p>
                            {report.buyer?.email && (
                              <p className="text-xs text-gray-500">
                                {report.buyer.email}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-gray-200 mt-4 pt-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Order ID */}
                          <div className="flex items-center gap-2">
                            <ShoppingBag
                              className="text-gray-400"
                              fontSize="small"
                            />
                            <div>
                              <p className="text-xs text-gray-500">رقم الطلب</p>
                              <p className="font-mono text-sm text-gray-700">
                                #{getDisplayOrderNumber(report.order || report.orderId) || "غير متاح"}
                              </p>
                            </div>
                          </div>

                          {/* Service Title */}
                          <div className="flex items-center gap-2">
                            <Store className="text-gray-400" fontSize="small" />
                            <div>
                              <p className="text-xs text-gray-500">الخدمة</p>
                              <p className="text-sm text-gray-700 truncate max-w-[200px]">
                                {report.service?.title ||
                                  report.order?.serviceTitle ||
                                  "غير متاح"}
                              </p>
                            </div>
                          </div>

                          {/* Amount */}
                          <div className="flex items-center gap-2">
                            <AttachMoney
                              className="text-green-500"
                              fontSize="small"
                            />
                            <div>
                              <p className="text-xs text-gray-500">المبلغ</p>
                              <p className="font-bold text-green-600">
                                {report.order?.amount || "0"} ريال
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Admin Notes (if reviewed) */}
                    {report.status === "reviewed" && report.adminNotes && (
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
                        <div className="flex items-start gap-2">
                          <Notes className="text-blue-600" fontSize="small" />
                          <div>
                            <p className="text-xs text-blue-600 mb-1">
                              ملاحظات الإدارة
                            </p>
                            <p className="text-sm text-blue-800">
                              {report.adminNotes}
                            </p>
                          </div>
                        </div>
                        {report.reviewedAt && (
                          <p className="text-xs text-blue-500 mt-2">
                            تمت المراجعة: {formatDate(report.reviewedAt)}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col gap-3 pt-4 border-t">
                      {/* View Chat Button */}
                      <button
                        onClick={() => handleViewChat(report.orderId)}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-100 text-blue-700 rounded-xl hover:bg-blue-200 transition-colors font-bold"
                      >
                        <Chat fontSize="small" />
                        عرض المحادثة
                      </button>

                      {/* Money Decision Buttons (only for pending reports) */}
                      {report.status === "pending" && (
                        <>
                          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-center">
                            <p className="text-sm text-yellow-800 font-bold mb-1">
                              <AccountBalanceWallet
                                fontSize="small"
                                className="ml-1"
                              />
                              تحديد مصير المبلغ: {report.order?.amount || 0}{" "}
                              ريال
                            </p>
                            <p className="text-xs text-yellow-600">
                              اختر إما استرداد المبلغ لطالب الخدمة أو تحويله لمقدم الخدمة
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            {/* Refund to Buyer */}
                            <button
                              onClick={() => openDecisionModal(report, "buyer")}
                              disabled={processingId === report.id}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-bold shadow-lg shadow-red-500/20"
                            >
                              {processingId === report.id ? (
                                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <>
                                  <Cancel fontSize="small" />
                                  استرداد لطالب الخدمة
                                </>
                              )}
                            </button>

                            {/* Release to Seller */}
                            <button
                              onClick={() =>
                                openDecisionModal(report, "seller")
                              }
                              disabled={processingId === report.id}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-bold shadow-lg shadow-green-600/20"
                            >
                              {processingId === report.id ? (
                                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <>
                                  <CheckCircle fontSize="small" />
                                  تحويل لمقدم الخدمة
                                </>
                              )}
                            </button>
                          </div>

                          {/* Mark as Reviewed Only (without money decision) */}
                          <button
                            onClick={() => openNotesModal(report.id)}
                            disabled={processingId === report.id}
                            className="flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
                          >
                            <Notes fontSize="small" />
                            إغلاق البلاغ بدون تحويل مالي
                          </button>
                        </>
                      )}

                      {/* Show decision result for reviewed reports */}
                      {report.status === "reviewed" && report.adminNotes && (
                        <div
                          className={`rounded-xl p-3 text-center ${
                            report.adminNotes.includes("استرداد")
                              ? "bg-red-50 border border-red-200"
                              : report.adminNotes.includes("تحويل")
                              ? "bg-green-50 border border-green-200"
                              : "bg-gray-50 border border-gray-200"
                          }`}
                        >
                          <p
                            className={`text-sm font-bold ${
                              report.adminNotes.includes("استرداد")
                                ? "text-red-700"
                                : report.adminNotes.includes("تحويل")
                                ? "text-green-700"
                                : "text-gray-700"
                            }`}
                          >
                            {report.adminNotes.includes("استرداد") && (
                              <Cancel fontSize="small" className="ml-1" />
                            )}
                            {report.adminNotes.includes("تحويل") && (
                              <CheckCircle fontSize="small" className="ml-1" />
                            )}
                            القرار: {report.adminNotes}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Notes Modal */}
      {notesModal.open && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 animate-fade-in"
          onClick={closeNotesModal}
        >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl animate-modal-in"
              dir="rtl"
            >
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Notes className="text-gray-600 text-4xl" />
              </div>

              <h3 className="text-xl font-bold text-gray-900 text-center mb-4">
                إغلاق البلاغ
              </h3>

              <div className="mb-4">
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  ملاحظات الإدارة (اختياري)
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="أضف ملاحظاتك حول القرار المتخذ..."
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent resize-none"
                  rows={4}
                />
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => handleMarkAsReviewed(notesModal.reportId)}
                  disabled={processingId === notesModal.reportId}
                  className="w-full py-3 bg-gray-600 text-white font-bold rounded-xl hover:bg-gray-700 transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
                >
                  {processingId === notesModal.reportId ? (
                    <>
                      <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      جاري المعالجة...
                    </>
                  ) : (
                    <>
                      <CheckCircle fontSize="small" />
                      إغلاق البلاغ
                    </>
                  )}
                </button>

                <button
                  onClick={closeNotesModal}
                  disabled={processingId === notesModal.reportId}
                  className="w-full py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Decision Modal (Release to Buyer or Seller) */}
      {decisionModal.open && decisionModal.report && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 animate-fade-in"
          onClick={closeDecisionModal}
        >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl animate-modal-in"
              dir="rtl"
            >
              {/* Icon based on action */}
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                  decisionModal.action === "buyer"
                    ? "bg-red-100"
                    : "bg-green-100"
                }`}
              >
                {decisionModal.action === "buyer" ? (
                  <Cancel className="text-red-600 text-4xl" />
                ) : (
                  <CheckCircle className="text-green-600 text-4xl" />
                )}
              </div>

              <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
                {decisionModal.action === "buyer"
                  ? "استرداد المبلغ لطالب الخدمة"
                  : "تحويل المبلغ لمقدم الخدمة"}
              </h3>

              {/* Amount Display */}
              <div
                className={`rounded-xl p-4 mb-4 text-center ${
                  decisionModal.action === "buyer" ? "bg-red-50" : "bg-green-50"
                }`}
              >
                <p className="text-sm text-gray-600 mb-1">المبلغ</p>
                <p
                  className={`text-3xl font-bold ${
                    decisionModal.action === "buyer"
                      ? "text-red-600"
                      : "text-green-600"
                  }`}
                >
                  {decisionModal.report.order?.amount || 0} ريال
                </p>
                {decisionModal.action === "seller" && (
                  <p className="text-xs text-gray-500 mt-1">
                    سيحصل مقدم الخدمة على{" "}
                    {((decisionModal.report.order?.amount || 0) * 0.9).toFixed(
                      0
                    )}{" "}
                    ريال (بعد خصم العمولة 10%)
                  </p>
                )}
              </div>

              {/* Recipient Info */}
              <div className="bg-gray-50 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      decisionModal.action === "buyer"
                        ? "bg-blue-100"
                        : "bg-orange-100"
                    }`}
                  >
                    {decisionModal.action === "buyer" ? (
                      <Person className="text-blue-600" fontSize="small" />
                    ) : (
                      <Store className="text-orange-600" fontSize="small" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">
                      {decisionModal.action === "buyer"
                        ? "المستلم: طالب الخدمة"
                        : "المستلم: مقدم الخدمة"}
                    </p>
                    <p className="font-bold text-gray-900">
                      {decisionModal.action === "buyer"
                        ? decisionModal.report.buyer?.fullName || "غير متاح"
                        : decisionModal.report.seller?.fullName || "غير متاح"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div className="mb-4">
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  ملاحظات الإدارة (اختياري)
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="أضف ملاحظاتك حول القرار..."
                  className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:border-transparent resize-none ${
                    decisionModal.action === "buyer"
                      ? "border-red-200 focus:ring-red-500"
                      : "border-green-200 focus:ring-green-500"
                  }`}
                  rows={3}
                />
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <button
                  onClick={
                    decisionModal.action === "buyer"
                      ? handleReleaseToBuyer
                      : handleReleaseToSeller
                  }
                  disabled={processingId === decisionModal.report.id}
                  className={`w-full py-3 text-white font-bold rounded-xl transition-colors disabled:opacity-70 flex items-center justify-center gap-2 ${
                    decisionModal.action === "buyer"
                      ? "bg-red-500 hover:bg-red-600"
                      : "bg-green-600 hover:bg-green-700"
                  }`}
                >
                  {processingId === decisionModal.report.id ? (
                    <>
                      <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      جاري المعالجة...
                    </>
                  ) : (
                    <>
                      <AccountBalanceWallet fontSize="small" />
                      {decisionModal.action === "buyer"
                        ? "تأكيد الاسترداد لطالب الخدمة"
                        : "تأكيد التحويل لمقدم الخدمة"}
                    </>
                  )}
                </button>

                <button
                  onClick={closeDecisionModal}
                  disabled={processingId === decisionModal.report.id}
                  className="w-full py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default AdminProblemReportsPage;
