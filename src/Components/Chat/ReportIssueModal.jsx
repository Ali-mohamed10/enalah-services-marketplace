import { ReportProblem, Close, Check } from "@mui/icons-material";

/**
 * ReportIssueModal Component
 * Modal for sellers to report issues with orders
 */
const ReportIssueModal = ({ isOpen, onClose, onConfirm, loading }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 overflow-y-auto animate-fade-in"
      onClick={() => !loading && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl animate-modal-in"
        dir="rtl"
      >
        {/* Header Icon */}
        <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <ReportProblem className="text-orange-600 text-4xl" />
        </div>

        {/* Title */}
        <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
          الإبلاغ عن مشكلة
        </h3>

        {/* Description */}
        <div className="bg-gray-50 rounded-xl p-4 mb-6">
          <p className="text-gray-700 text-center leading-relaxed">
            ستقوم الإدارة بمراجعة المحادثة واتخاذ الإجراء المناسب بشأن هذا
            الطلب.
          </p>
        </div>

        {/* Info Notice */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-6">
          <p className="text-blue-700 text-sm text-center">
            💡 سيتم إشعارك بنتيجة المراجعة عبر الإشعارات
          </p>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={onConfirm}
            disabled={loading}
            className="w-full py-3 bg-linear-to-r from-orange-500 to-red-500 text-white font-bold rounded-xl hover:from-orange-600 hover:to-red-600 transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
          >
            {loading ? (
              <>
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                جاري الإرسال...
              </>
            ) : (
              <>
                <Check fontSize="small" />
                تأكيد الإبلاغ
              </>
            )}
          </button>

          <button
            onClick={onClose}
            disabled={loading}
            className="w-full py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Close fontSize="small" />
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportIssueModal;
