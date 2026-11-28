import React, { useState } from "react";
import { Warning, Close } from "@mui/icons-material";

const DeleteAccountModal = ({ isOpen, onClose, onConfirm, isDeleting }) => {
  const [confirmText, setConfirmText] = useState("");
  const CONFIRM_PHRASE = "احذف حسابي";

  const handleConfirm = () => {
    if (confirmText === CONFIRM_PHRASE) {
      onConfirm();
    }
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fadeIn"
          />

          {/* Modal */}
          <div
            className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-slideUp"
          >
            {/* Header with Warning */}
            <div className="bg-linear-to-r from-red-500 to-red-600 p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-full">
                    <Warning fontSize="large" />
                  </div>
                  <h2 className="text-2xl font-bold">تحذير!</h2>
                </div>
                <button
                  onClick={onClose}
                  disabled={isDeleting}
                  className="text-white/80 hover:text-white transition-colors disabled:opacity-50"
                >
                  <Close />
                </button>
              </div>
              <p className="text-red-50 text-sm">
                هذا الإجراء لا يمكن التراجع عنه
              </p>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div className="bg-red-50 border-r-4 border-red-500 p-4 rounded-lg">
                <h3 className="font-bold text-gray-800 mb-2">
                  سيتم حذف البيانات التالية نهائياً:
                </h3>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-center gap-2">
                    <span className="text-red-500">•</span>
                    <span>جميع بياناتك الشخصية</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-red-500">•</span>
                    <span>جميع الخدمات المنشورة</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-red-500">•</span>
                    <span>المحادثات والرسائل</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-red-500">•</span>
                    <span>التقييمات والمراجعات</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-red-500">•</span>
                    <span>الخدمات المفضلة</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-red-500">•</span>
                    <span>سجل المعاملات</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  للتأكيد، اكتب:{" "}
                  <span className="font-bold text-red-600">
                    {CONFIRM_PHRASE}
                  </span>
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  disabled={isDeleting}
                  placeholder="اكتب العبارة هنا..."
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  dir="rtl"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={onClose}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={confirmText !== CONFIRM_PHRASE || isDeleting}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
                >
                  {isDeleting ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>جاري الحذف...</span>
                    </div>
                  ) : (
                    "حذف الحساب نهائياً"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DeleteAccountModal;
