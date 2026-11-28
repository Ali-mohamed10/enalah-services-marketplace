import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { isAdmin } from "../../utils/adminUtils";
import { useNavigate } from "react-router-dom";
import {
  getAllDiscountCodes,
  addDiscountCode,
  updateDiscountCode,
  deleteDiscountCode,
} from "../../services/firebaseService";
import AdminPromoBannerModal from "../../Components/Admin/AdminPromoBannerModal";
import { HiPlus, HiPencil, HiTrash, HiCurrencyDollar, HiGift } from "react-icons/hi";

const AdminDiscountCodes = () => {
  const { user, userData, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPromoBannerModal, setShowPromoBannerModal] = useState(false);
  const [editingCode, setEditingCode] = useState(null);
  
  const [formData, setFormData] = useState({
    code: "",
    percentage: "",
  });

  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check admin access
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate("/auth/signin");
        return;
      }
      if (!isAdmin(userData)) {
        navigate("/");
        return;
      }
    }
  }, [user, userData, authLoading, navigate]);

  const fetchCodes = async () => {
    setLoading(true);
    try {
      const data = await getAllDiscountCodes();
      setCodes(data);
    } catch (err) {
      console.error("Error fetching discount codes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && isAdmin(userData)) {
      fetchCodes();
    }
  }, [user, userData]);

  const handleOpenModal = (code = null) => {
    if (code) {
      setEditingCode(code);
      setFormData({
        code: code.code,
        percentage: code.percentage,
      });
    } else {
      setEditingCode(null);
      setFormData({
        code: "",
        percentage: "",
      });
    }
    setError(null);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFormLoading(true);

    try {
      const percentage = Number(formData.percentage);
      if (isNaN(percentage) || percentage <= 0 || percentage > 100) {
        throw new Error("يجب أن تكون نسبة الخصم بين 1 و 100");
      }
      if (!formData.code.trim()) {
        throw new Error("كود الخصم مطلوب");
      }

      const dataToSave = {
        code: formData.code.trim(),
        percentage,
      };

      if (editingCode) {
        await updateDiscountCode(editingCode.id, dataToSave);
      } else {
        await addDiscountCode(dataToSave);
      }

      setShowModal(false);
      fetchCodes(); // Refresh
    } catch (err) {
      setError(err.message || "حدث خطأ أثناء حفظ كود الخصم");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("هل أنت متأكد من حذف كود الخصم هذا؟")) return;
    
    try {
      await deleteDiscountCode(id);
      fetchCodes();
    } catch {
      alert("حدث خطأ أثناء الحذف");
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-main mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
              <HiCurrencyDollar className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">أكواد الخصم</h1>
              <p className="text-gray-500 text-sm">إدارة أكواد خصم الأرباح</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPromoBannerModal(true)}
              className="px-4 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold rounded-xl flex items-center gap-2 transition-colors border border-amber-200 shadow-xs"
            >
              <HiGift className="w-5 h-5 text-amber-600" />
              إعدادات البانر الترويجي
            </button>

            <button
              onClick={() => handleOpenModal()}
              className="px-5 py-2.5 bg-main hover:bg-main-muted text-white font-bold rounded-xl flex items-center gap-2 transition-colors shadow-md shadow-main/20"
            >
              <HiPlus className="w-5 h-5" />
              إضافة كود خصم
            </button>
          </div>
        </div>

        {/* Promo Banner Settings Modal */}
        <AdminPromoBannerModal
          isOpen={showPromoBannerModal}
          onClose={() => setShowPromoBannerModal(false)}
          onSuccess={fetchCodes}
        />

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-900">كود الخصم</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-900">نسبة الخصم (%)</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-900">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {codes.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="px-6 py-8 text-center text-gray-500">
                      لا يوجد أكواد خصم حالياً
                    </td>
                  </tr>
                ) : (
                  codes.map((code) => (
                    <tr key={code.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-mono font-bold bg-gray-100 px-3 py-1 rounded-lg text-gray-800">
                          {code.code}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-green-50 text-green-700">
                          {code.percentage}%
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleOpenModal(code)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="تعديل"
                          >
                            <HiPencil className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleDelete(code.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="حذف"
                          >
                            <HiTrash className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-fade-up">
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h3 className="text-xl font-bold text-gray-900">
                  {editingCode ? "تعديل كود خصم" : "إضافة كود خصم"}
                </h3>
              </div>
              
              <form onSubmit={handleSubmit} className="p-6">
                {error && (
                  <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-xl text-sm font-medium">
                    {error}
                  </div>
                )}
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-900 mb-2">
                      كود الخصم (نص)
                    </label>
                    <input
                      type="text"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all font-mono"
                      placeholder="مثال: Enala50"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-gray-900 mb-2">
                      نسبة الخصم (%)
                    </label>
                    <input
                      type="number"
                      value={formData.percentage}
                      onChange={(e) => setFormData({ ...formData, percentage: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                      placeholder="مثال: 50"
                      min="1"
                      max="100"
                      required
                    />
                    <p className="mt-2 text-xs text-gray-500">
                      يُطبق هذا الخصم على نسبة ربح المنصة (50%) المضافة على السعر الأصلي للخدمة.
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="flex-1 px-4 py-2.5 bg-main hover:bg-main-muted text-white font-bold rounded-xl transition-colors disabled:opacity-70 flex justify-center items-center shadow-md shadow-main/20"
                  >
                    {formLoading ? (
                      <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    ) : (
                      "حفظ الكود"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDiscountCodes;
