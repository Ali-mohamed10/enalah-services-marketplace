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
  HiTag
} from "react-icons/hi";
import { supabase } from "../../lib/supabaseClient";
import { toast } from "react-toastify";

const CustomerNotesTable = ({ notes, loading }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedNote, setSelectedNote] = useState(null);
  const notesPerPage = 10;

  // Pagination logic
  const indexOfLastNote = currentPage * notesPerPage;
  const indexOfFirstNote = indexOfLastNote - notesPerPage;
  const currentNotes = notes.slice(indexOfFirstNote, indexOfLastNote);
  const totalPages = Math.ceil(notes.length / notesPerPage);

  const formatDate = (timestamp) => {
    const date = parseDate(timestamp);
    if (!date) return "غير متوفر";
    try {
      return format(date, "dd MMMM yyyy - HH:mm", { locale: ar });
    } catch {
      return "غير متوفر";
    }
  };

  const handleDeleteNote = async (noteId, e) => {
    e.stopPropagation();

    try {
      const { error } = await supabase
        .from("customer_notes")
        .delete()
        .eq("id", noteId);
      if (error) throw error;

      toast.success("تم حذف الملاحظة بنجاح", {
        position: "top-center",
        autoClose: 3000,
      });

      // Simple reload to refresh
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (error) {
      console.error("Error deleting note:", error);
      toast.error("حدث خطأ أثناء حذف الملاحظة", {
        position: "top-center",
        autoClose: 3000,
      });
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 mt-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center mt-8 animate-fade-up">
        <HiTag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-700 mb-2">
          لا توجد ملاحظات
        </h3>
        <p className="text-gray-500">لم يتم استلام أي شكاوى أو اقتراحات بعد</p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-2xl shadow-lg animate-fade-up mt-8">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">ملاحظات العملاء (الشكاوى والإقتراحات)</h2>
          <p className="text-sm text-gray-600 mt-1">
            إجمالي الملاحظات: {notes.length}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  النوع
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <HiUser className="w-4 h-4" />
                    الاسم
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
              {currentNotes.map((note, index) => (
                <tr
                  key={note.id}
                  onClick={() => setSelectedNote(note)}
                  className="hover:bg-blue-50 transition-colors duration-200 cursor-pointer animate-fade-in"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        note.type === "complaint"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {note.type === "complaint" ? "شكوى" : "اقتراح"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {note.fullName}
                    </div>
                    <div className="text-xs text-gray-500">{note.email}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div
                      className="text-sm text-gray-700 max-w-md truncate"
                      title={note.message}
                    >
                      {note.message}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">
                      {formatDate(note.createdAt)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <button
                      onClick={(e) => handleDeleteNote(note.id, e)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                      title="حذف الملاحظة"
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
              عرض {indexOfFirstNote + 1} -{" "}
              {Math.min(indexOfLastNote, notes.length)} من {notes.length}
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

      {/* Note Modal */}
      {selectedNote && (
        <div
          onClick={() => setSelectedNote(null)}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full animate-modal-in"
          >
            {/* Modal Header */}
            <div
              className={`p-6 text-white ${
                selectedNote.type === "complaint"
                  ? "bg-linear-to-r from-red-500 to-red-600"
                  : "bg-linear-to-r from-yellow-500 to-yellow-600"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold">
                  {selectedNote.type === "complaint" ? "تفاصيل الشكوى" : "تفاصيل الاقتراح"}
                </h3>
                <button
                  onClick={() => setSelectedNote(null)}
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
                      {selectedNote.fullName}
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
                      href={`mailto:${selectedNote.email}`}
                      className="text-lg font-medium text-blue-600 hover:text-blue-700 hover:underline"
                    >
                      {selectedNote.email}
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
                      {formatDate(selectedNote.createdAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Message Content */}
              <div className="border-t border-gray-200 pt-6">
                <h4 className="text-lg font-bold text-gray-900 mb-3">
                  التفاصيل
                </h4>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-gray-700 wrap-break-word leading-relaxed">
                    {selectedNote.message}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end gap-3 rounded-b-2xl">
              <button
                onClick={() => setSelectedNote(null)}
                className="px-6 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors duration-200"
              >
                إغلاق
              </button>
              <a
                href={`mailto:${selectedNote.email}`}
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

export default CustomerNotesTable;
