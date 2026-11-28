import { useState, useEffect } from "react";
import {
  getFinancialSettings,
  updateFinancialSettings,
  DEFAULT_FINANCIAL_SETTINGS,
} from "../../services/platformSettingsService";
import { toast } from "react-toastify";
import { HiX, HiCurrencyDollar, HiCheck } from "react-icons/hi";

const AdminFinancialSettingsModal = ({ isOpen, onClose, adminUid }) => {
  const [profitPercentage, setProfitPercentage] = useState(DEFAULT_FINANCIAL_SETTINGS.platformProfitPercentage);
  const [vatPercentage, setVatPercentage] = useState(DEFAULT_FINANCIAL_SETTINGS.vatPercentage);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const loadSettings = async () => {
      setLoading(true);
      try {
        const settings = await getFinancialSettings();
        if (settings) {
          setProfitPercentage(settings.platformProfitPercentage ?? DEFAULT_FINANCIAL_SETTINGS.platformProfitPercentage);
          setVatPercentage(settings.vatPercentage ?? DEFAULT_FINANCIAL_SETTINGS.vatPercentage);
        }
      } catch {
        toast.error("فشل تحميل الإعدادات المالية");
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e?.preventDefault();
    if (saving) return;

    const profitNum = Math.max(0, Math.min(100, Number(profitPercentage) || 0));
    const vatNum = Math.max(0, Math.min(100, Number(vatPercentage) || 0));

    setSaving(true);
    try {
      await updateFinancialSettings({
        platformProfitPercentage: profitNum,
        vatPercentage: vatNum,
        adminUid,
      });

      toast.success("تم الحفظ بنجاح!");
      onClose();
    } catch (err) {
      console.error("Failed to update financial settings:", err);
      toast.error("حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100 relative"
        dir="rtl"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-1.5 rounded-full transition-colors"
          title="إغلاق"
        >
          <HiX className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <HiCurrencyDollar className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-gray-900">
            إعدادات العمولات والضرائب
          </h2>
        </div>

        {loading ? (
          <div className="py-8 text-center">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-gray-500">جاري التحميل...</p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            {/* Input 1: Platform Profit % */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                نسبة ربح / عمولة المنصة
              </label>
              <div className="flex items-center rounded-xl border border-gray-300 bg-gray-50 focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 overflow-hidden transition-all">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={profitPercentage}
                  onChange={(e) => setProfitPercentage(e.target.value)}
                  className="w-full bg-transparent px-4 py-2.5 text-base font-bold text-gray-900 outline-none"
                  placeholder="10"
                  dir="ltr"
                  required
                />
                <span className="px-3.5 py-2.5 bg-gray-100 text-gray-600 font-bold text-sm border-r border-gray-200 select-none">
                  %
                </span>
              </div>
            </div>

            {/* Input 2: VAT % */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                ضريبة القيمة المضافة (VAT)
              </label>
              <div className="flex items-center rounded-xl border border-gray-300 bg-gray-50 focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 overflow-hidden transition-all">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={vatPercentage}
                  onChange={(e) => setVatPercentage(e.target.value)}
                  className="w-full bg-transparent px-4 py-2.5 text-base font-bold text-gray-900 outline-none"
                  placeholder="15"
                  dir="ltr"
                  required
                />
                <span className="px-3.5 py-2.5 bg-gray-100 text-gray-600 font-bold text-sm border-r border-gray-200 select-none">
                  %
                </span>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 text-sm font-bold text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-all"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <span>جاري الحفظ...</span>
                ) : (
                  <>
                    <HiCheck className="w-4 h-4" />
                    <span>حفظ</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminFinancialSettingsModal;
