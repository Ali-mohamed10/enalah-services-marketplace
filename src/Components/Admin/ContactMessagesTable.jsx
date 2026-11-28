import { useState } from "react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { parseDate } from "../../utils/dateUtils";
import {
  HiMail,
  HiUser,
  HiCalendar,
  HiChevronLeft,
  HiChevronRight,
  HiX,
  HiTrash,
} from "react-icons/hi";
import { supabase } from "../../lib/supabaseClient";
import { toast } from "react-toastify";

const ContactMessagesTable = ({ messages, loading }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const messagesPerPage = 10;

  // Pagination logic
  const indexOfLastMessage = currentPage * messagesPerPage;
  const indexOfFirstMessage = indexOfLastMessage - messagesPerPage;
  const currentMessages = messages.slice(
    indexOfFirstMessage,
    indexOfLastMessage
  );
  const totalPages = Math.ceil(messages.length / messagesPerPage);

  const formatDate = (timestamp) => {
    const date = parseDate(timestamp);
    if (!date) return "غير متوفر";
    try {
      return format(date, "dd MMMM yyyy - HH:mm", { locale: ar });
    } catch {
      return "غير متوفر";
    }
  };

  const handleDeleteMessage = async (messageId, e) => {
    // منع فتح الـ Modal عند الضغط على زر الحذف
    e.stopPropagation();

    try {
      const { error } = await supabase
        .from("contact_messages")
        .delete()
        .eq("id", messageId);
      if (error) throw error;

      toast.success("تم حذف الرسالة بنجاح", {
        position: "top-center",
        autoClose: 3000,
      });

      // Reload the page to refresh the messages list
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (error) {
      console.error("Error deleting message:", error);
      toast.error("حدث خطأ أثناء حذف الرسالة", {
        position: "top-center",
        autoClose: 3000,
      });
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div
        className="bg-white rounded-2xl shadow-lg p-12 text-center animate-fade-up"
      >
        <HiMail className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-700 mb-2">
          لا توجد رسائل
        </h3>
        <p className="text-gray-500">لم يتم استلام أي رسائل اتصال بعد</p>
      </div>
    );
  }

  return (
    <>
      <div
        className="bg-white rounded-2xl shadow-lg animate-fade-up"
      >
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">رسائل التواصل</h2>
          <p className="text-sm text-gray-600 mt-1">
            إجمالي الرسائل: {messages.length}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <HiUser className="w-4 h-4" />
                    الاسم
                  </div>
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <HiMail className="w-4 h-4" />
                    البريد الإلكتروني
                  </div>
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  الرسالة
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <HiCalendar className="w-4 h-4" />
                    التاريخ
                  </div>
                </th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  حذف
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentMessages.map((message, index) => (
                <tr
                  key={message.id}
                  onClick={() => setSelectedMessage(message)}
                  className="hover:bg-blue-50 transition-colors duration-200 cursor-pointer animate-fade-in"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {message.fullName}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{message.email}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div
                      className="text-sm text-gray-700 max-w-md truncate"
                      title={message.message}
                    >
                      {message.message}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">
                      {formatDate(message.createdAt)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <button
                      onClick={(e) => handleDeleteMessage(message.id, e)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                      title="حذف الرسالة"
                    >
                      <HiTrash className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              عرض {indexOfFirstMessage + 1} -{" "}
              {Math.min(indexOfLastMessage, messages.length)} من{" "}
              {messages.length}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                <HiChevronRight className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-2 rounded-lg transition-all duration-200 ${
                        currentPage === page
                          ? "bg-main text-white shadow-sm"
                          : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      {page}
                    </button>
                  )
                )}
              </div>
              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                <HiChevronLeft className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Message Modal */}
      {selectedMessage && (
        <div
          onClick={() => setSelectedMessage(null)}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full animate-modal-in"
          >
              {/* Modal Header */}
              <div className="bg-linear-to-r from-blue-600 to-blue-700 p-6 text-white">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-bold">تفاصيل الرسالة</h3>
                  <button
                    onClick={() => setSelectedMessage(null)}
                    className="p-2 hover:bg-white/20 rounded-full transition-colors duration-200"
                  >
                    <HiX className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
                {/* Sender Info */}
                <div className="mb-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <HiUser className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 mb-1">الاسم</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {selectedMessage.fullName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-green-100 rounded-lg">
                      <HiMail className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 mb-1">
                        البريد الإلكتروني
                      </p>
                      <a
                        href={`mailto:${selectedMessage.email}`}
                        className="text-lg font-medium text-blue-600 hover:text-blue-700 hover:underline"
                      >
                        {selectedMessage.email}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-purple-100 rounded-lg">
                      <HiCalendar className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 mb-1">التاريخ</p>
                      <p className="text-lg font-medium text-gray-900">
                        {formatDate(selectedMessage.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Message Content */}
                <div className="border-t border-gray-200 pt-6">
                  <h4 className="text-lg font-bold text-gray-900 mb-3">
                    محتوى الرسالة
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-700 break-words leading-relaxed">
                      {selectedMessage.message}
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => setSelectedMessage(null)}
                  className="px-6 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                >
                  إغلاق
                </button>
                <a
                  href={`mailto:${selectedMessage.email}`}
                  className="px-6 py-2 rounded-lg bg-main text-white hover:bg-main-muted transition-colors duration-200 shadow-md shadow-main/20"
                >
                  الرد عبر البريد
                </a>
              </div>
            </div>
          </div>
        )}
    </>
  );
};

export default ContactMessagesTable;
