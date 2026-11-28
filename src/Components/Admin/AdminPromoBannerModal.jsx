import { useState, useEffect } from "react";
import {
  getPromoBannerSettings,
  updatePromoBannerSettings,
  getAllDiscountCodes,
} from "../../services/firebaseService";
import { toast } from "react-toastify";
import {
  HiGift,
  HiX,
  HiEye,
  HiEyeOff,
  HiClipboardCopy,
  HiCheck,
  HiRefresh,
} from "react-icons/hi";

const BANNER_STORAGE_KEY = "enalah_dismissed_promo_banner_v1";

const AdminPromoBannerModal = ({ isOpen, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [discountCodes, setDiscountCodes] = useState([]);
  const [formData, setFormData] = useState({
    enabled: true,
    discountCode: "ESKAN",
    discountPercentage: 10,
    title: "عرض ترحيبي",
    text: "",
    dismissHours: 24,
  });

  // Fetch current settings & discount codes on modal open
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const loadData = async () => {
      setLoading(true);
      try {
        const [currentSettings, codes] = await Promise.all([
          getPromoBannerSettings(),
          getAllDiscountCodes(),
        ]);

        if (isMounted) {
          if (currentSettings) {
            setFormData({
              enabled: currentSettings.enabled ?? true,
              discountCode: currentSettings.discountCode || "ESKAN",
              discountPercentage: currentSettings.discountPercentage || 10,
              title: currentSettings.title || "عرض ترحيبي",
              text: currentSettings.text || "",
              dismissHours: currentSettings.dismissHours !== undefined ? Number(currentSettings.dismissHours) : 24,
            });
          }
          setDiscountCodes(codes || []);
        }
      } catch (_err) {
        toast.error("فشل تحميل إعدادات البانر");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const handleSelectDiscountCode = (codeStr) => {
    const found = discountCodes.find((c) => c.code === codeStr);
    setFormData((prev) => ({
      ...prev,
      discountCode: codeStr,
      discountPercentage: found?.percentage ? Number(found.percentage) : prev.discountPercentage,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.discountCode.trim()) {
      toast.error("يرجى إدخال أو اختيار كود خصم");
      return;
    }

    setSaving(true);
    try {
      await updatePromoBannerSettings({
        enabled: Boolean(formData.enabled),
        discountCode: formData.discountCode.trim().toUpperCase(),
        discountPercentage: Number(formData.discountPercentage) || 0,
        title: formData.title.trim() || "عرض ترحيبي",
        text: formData.text.trim(),
        dismissHours: Number(formData.dismissHours) || 24,
      });

      // Clear local dismissal so the admin immediately sees it
      try {
        localStorage.removeItem(BANNER_STORAGE_KEY);
      } catch {
        // ignore
      }

      toast.success("تم تحديث إعدادات البانر الترويجي بنجاح! 🎉");
      if (onSuccess) onSuccess();
      onClose();
    } catch (_err) {
      toast.error("حدث خطأ أثناء حفظ الإعدادات");
    } finally {
      setSaving(false);
    }
  };

  const handleResetLocalDismiss = () => {
    try {
      localStorage.removeItem(BANNER_STORAGE_KEY);
      toast.info("تمت استعادة إظهار البانر في متصفحك! ✅");
    } catch {
      // ignore
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-gray-100 text-right text-gray-900 animate-modal-in max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-main/10 text-main">
              <HiGift className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-gray-900">
                إعدادات البانر الترويجي (الصفحة الرئيسية)
              </h3>
              <p className="text-xs text-gray-500">
                التحكم الكامل في ظهور البانر وأكواد الخصم المعروضة للزوار
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <HiX className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
            <HiRefresh className="w-5 h-5 animate-spin text-main" />
            جاري تحميل الإعدادات...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
            {/* Visibility Toggle Switch */}
            <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-200">
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-lg ${
                    formData.enabled
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {formData.enabled ? (
                    <HiEye className="w-5 h-5" />
                  ) : (
                    <HiEyeOff className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="font-bold text-gray-900">
                    حالة البانر الترويجي
                  </p>
                  <p className="text-xs text-gray-500">
                    {formData.enabled
                      ? "البانر ظاهر ونشط لجميع الزوار"
                      : "البانر معطل ومخفي عن الزوار"}
                  </p>
                </div>
              </div>

              {/* Switch */}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.enabled}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      enabled: e.target.checked,
                    }))
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-main"></div>
              </label>
            </div>

            {/* Discount Code Selection */}
            <div>
              <label className="block font-bold text-gray-700 mb-1.5">
                كود الخصم المرتبط 🏷️
              </label>

              {discountCodes.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {discountCodes.map((c) => (
                    <button
                      key={c.id || c.code}
                      type="button"
                      onClick={() => handleSelectDiscountCode(c.code)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-colors border ${
                        formData.discountCode === c.code
                          ? "bg-main text-white border-main shadow-xs"
                          : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {c.code} ({c.percentage}%)
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="text"
                    value={formData.discountCode}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        discountCode: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="مثل ESKAN"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-main focus:outline-hidden text-xs font-mono font-bold uppercase"
                    required
                  />
                  <p className="text-[11px] text-gray-500 mt-0.5">رمز الكود</p>
                </div>
                <div>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formData.discountPercentage}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        discountPercentage: e.target.value,
                      }))
                    }
                    placeholder="10"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-main focus:outline-hidden text-xs font-bold"
                    required
                  />
                  <p className="text-[11px] text-gray-500 mt-0.5">نسبة الخصم (%)</p>
                </div>
              </div>
            </div>

            {/* Title & Badge */}
            <div>
              <label className="block font-bold text-gray-700 mb-1.5">
                عنوان الشارة (Badge Title)
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="مثال: عرض ترحيبي أو كود الخصم الحصري"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-main focus:outline-hidden text-xs"
              />
            </div>

            {/* Custom Text (Optional) */}
            <div>
              <label className="block font-bold text-gray-700 mb-1.5">
                نص العرض المخصص (اختياري)
              </label>
              <input
                type="text"
                value={formData.text}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, text: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-main focus:outline-hidden text-xs"
                placeholder={`اتركه فارغاً للاعتماد على: "احصل على خصم ${formData.discountPercentage}% على أول طلب خدمة لك!"`}
              />
            </div>

            {/* Dismissal Reappear Duration & Audience */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block font-bold text-gray-700 mb-1.5">
                  إعادة الظهور بعد الإغلاق ⏱️
                </label>
                <select
                  value={formData.dismissHours}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      dismissHours: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-main focus:outline-hidden text-xs bg-white"
                >
                  <option value="12">بعد 12 ساعة (نصف يوم)</option>
                  <option value="24">بعد 24 ساعة (يوم واحد) [افتراضي]</option>
                  <option value="48">بعد 48 ساعة (يومان)</option>
                  <option value="72">بعد 72 ساعة (3 أيام)</option>
                  <option value="168">بعد أسبوع كامل (7 أيام)</option>
                  <option value="720">بعد شهر كامل (30 يوماً)</option>
                  <option value="0">مع كل جلسة جديدة للموقع</option>
                </select>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  المدة التي يختفي فيها البانر إذا ضغط المستخدم على X
                </p>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1.5">
                  الجمهور المستهدف 🎯
                </label>
                <div className="p-2.5 bg-blue-50/70 border border-blue-150 rounded-xl text-xs space-y-1 text-blue-900">
                  <div className="font-bold flex items-center gap-1 text-blue-800">
                    <span>✓ المشترين والزوار الجدد</span>
                  </div>
                  <p className="text-[11px] text-blue-700 leading-relaxed">
                    مخفي تلقائياً عن حسابات البائعين لتوفير تجربة عمل سلسة لهم.
                  </p>
                </div>
              </div>
            </div>

            {/* Live Preview Box */}
            <div className="pt-2">
              <p className="text-xs font-bold text-gray-500 mb-1.5">
                معاينة مباشرة لشكل البانر:
              </p>
              <div className="rounded-xl overflow-hidden shadow-sm border border-main/20 bg-linear-to-r from-main-dark via-main to-primary text-white p-2.5 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 truncate">
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/30 text-[10px] font-bold shrink-0">
                    🎁 {formData.title || "عرض ترحيبي"}
                  </span>
                  <span className="truncate">
                    {formData.text ||
                      `احصل على خصم ${formData.discountPercentage}% على أول طلب!`}
                  </span>
                  <span className="px-2 py-0.5 bg-white/20 rounded font-mono font-bold text-amber-200 text-[10px]">
                    {formData.discountCode || "CODE"}
                  </span>
                </div>
                <HiX className="w-4 h-4 text-white/70 shrink-0" />
              </div>
            </div>

            {/* Reset Local Dismiss Button */}
            <div className="pt-1 flex items-center justify-between text-xs text-gray-500 bg-gray-50 p-2.5 rounded-xl border border-gray-150">
              <span>أغلقت البانر في متصفحك وتريد استعادته؟</span>
              <button
                type="button"
                onClick={handleResetLocalDismiss}
                className="px-2.5 py-1 bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 rounded-lg font-bold text-[11px] transition-colors"
              >
                استعادة الإظهار عندي 🔄
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 bg-main hover:bg-main-muted text-white rounded-xl text-xs font-bold transition-colors shadow-md shadow-main/20 disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {saving ? "جاري الحفظ..." : "حفظ الإعدادات 💾"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminPromoBannerModal;
