import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { isAdmin } from "../../utils/adminUtils";
import { useNavigate } from "react-router-dom";
import { getAllDiscountCodes } from "../../services/firebaseService";
import {
  triggerEmailCampaign,
  getPastCampaigns,
  getResendUsageStats,
} from "../../services/campaignService";
import { supabase } from "../../lib/supabaseClient";
import { toast } from "react-toastify";
import AdminPromoBannerModal from "../../Components/Admin/AdminPromoBannerModal";
import { formatDate } from "../../utils/dateUtils";
import {
  HiMail,
  HiGift,
  HiTrendingUp,
  HiSparkles,
  HiPaperAirplane,
  HiCheckCircle,
  HiExclamation,
  HiClock,
  HiUsers,
  HiEye,
} from "react-icons/hi";

const TEMPLATES = [
  {
    id: "special_offer",
    name: "عرض خاص وكود خصم 🎁",
    desc: "إرسال كود خصم حصري لتشجيع المشترين على تنفيذ أول طلب مع ضمان الرضا 100%.",
    defaultAudience: "buyers",
    color: "from-blue-500 to-cyan-500",
  },
  {
    id: "boost_sales",
    name: "تحفيز وتنشيط البائعين 💼",
    desc: "نصائح عملية للبائعين لتحديث خدماتهم ومتابعة قسم الطلبات غير المتوفرة لزيادة مبيعاتهم.",
    defaultAudience: "sellers",
    color: "from-emerald-500 to-teal-500",
  },
  {
    id: "welcome_back",
    name: "إعادة تنشيط المستخدمين 🌟",
    desc: "رسالة ترحيبية للمستخدمين الخاملين لتذكيرهم بمميزات وخدمات منصة إنالة المطورة.",
    defaultAudience: "all",
    color: "from-purple-500 to-indigo-500",
  },
  {
    id: "custom",
    name: "رسالة مخصصة بالكامل ✍️",
    desc: "كتابة عنوان ومحتوى ورابط مخصص بالكامل وإرساله للفئة المختارة.",
    defaultAudience: "all",
    color: "from-amber-500 to-orange-500",
  },
];

const AdminCampaigns = () => {
  const { user, userData, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [pastCampaigns, setPastCampaigns] = useState([]);
  const [discountCodes, setDiscountCodes] = useState([]);
  const [userCounts, setUserCounts] = useState({ total: 0, sellers: 0, buyers: 0, loading: true });
  const [resendStats, setResendStats] = useState({
    monthlyLimit: 3000,
    sentThisMonth: 0,
    remaining: 3000,
    percentageUsed: 0,
    dailyLimit: 100,
    sentToday: 0,
    dailyRemaining: 100,
    dailyPercentageUsed: 0,
    daysUntilMonthlyReset: 6,
    hoursUntilDailyReset: 5,
    loading: true,
  });
  const [loadingPast, setLoadingPast] = useState(true);
  const [sending, setSending] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showPromoBannerModal, setShowPromoBannerModal] = useState(false);

  // Form State
  const [campaignName, setCampaignName] = useState("حملة إطلاق كود الخصم الترحيبي");
  const [template, setTemplate] = useState("special_offer");
  const [targetAudience, setTargetAudience] = useState("buyers");
  const [testEmail, setTestEmail] = useState("");
  const [selectedDiscountCode, setSelectedDiscountCode] = useState("WELCOME30");
  const [discountPercentage, setDiscountPercentage] = useState(30);
  const [customTitle, setCustomTitle] = useState("");
  const [customMessage, setCustomMessage] = useState("");
  const [targetUrl, setTargetUrl] = useState("https://enalink.sa");
  const [buttonText, setButtonText] = useState("استكشف الخدمات الآن");

  // Admin access check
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
      setTestEmail(user.email || "");
    }
  }, [user, userData, authLoading, navigate]);

  const loadData = async () => {
    setLoadingPast(true);
    try {
      const [codes, campaigns, usageStats, totalCountRes, sellersCountRes, buyersCountRes] = await Promise.all([
        getAllDiscountCodes().catch(() => []),
        getPastCampaigns().catch(() => []),
        getResendUsageStats().catch(() => null),
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("profiles").select("*", { count: "exact", head: true }).eq("user_type", "seller"),
        supabase.from("profiles").select("*", { count: "exact", head: true }).eq("user_type", "buyer"),
      ]);
      setDiscountCodes(codes || []);
      setPastCampaigns(campaigns || []);
      if (usageStats) {
        setResendStats({
          monthlyLimit: usageStats.monthlyLimit || 3000,
          sentThisMonth: usageStats.sentThisMonth || 0,
          remaining: usageStats.remaining || 3000,
          percentageUsed: usageStats.percentageUsed || 0,
          dailyLimit: usageStats.dailyLimit || 100,
          sentToday: usageStats.sentToday || 0,
          dailyRemaining: usageStats.dailyRemaining !== undefined ? usageStats.dailyRemaining : 100,
          dailyPercentageUsed: usageStats.dailyPercentageUsed || 0,
          daysUntilMonthlyReset: usageStats.daysUntilMonthlyReset || 6,
          hoursUntilDailyReset: usageStats.hoursUntilDailyReset || 5,
          loading: false,
        });
      } else {
        setResendStats((prev) => ({ ...prev, loading: false }));
      }
      setUserCounts({
        total: totalCountRes?.count ?? 0,
        sellers: sellersCountRes?.count ?? 0,
        buyers: buyersCountRes?.count ?? 0,
        loading: false,
      });
    } catch (err) {
      console.error("Error loading campaign data:", err);
      setUserCounts((prev) => ({ ...prev, loading: false }));
      setResendStats((prev) => ({ ...prev, loading: false }));
    } finally {
      setLoadingPast(false);
    }
  };

  useEffect(() => {
    if (user && isAdmin(userData)) {
      loadData();
    }
  }, [user, userData]);

  const handleTemplateChange = (tmplId) => {
    setTemplate(tmplId);
    const tmpl = TEMPLATES.find((t) => t.id === tmplId);
    if (tmpl) {
      setTargetAudience(tmpl.defaultAudience);
      if (tmplId === "special_offer") {
        setCampaignName("حملة خصم حصري للمشترين");
        setTargetUrl("https://enalink.sa");
        setButtonText("استكشف الخدمات واستخدم الخصم الآن");
      } else if (tmplId === "boost_sales") {
        setCampaignName("حملة تحفيز البائعين وزيادة المبيعات");
        setTargetUrl("https://enalink.sa/missing-services");
        setButtonText("تصفح طلبات العملاء وقدم عروضك الآن");
      } else if (tmplId === "welcome_back") {
        setCampaignName("حملة إعادة تنشيط المستخدمين");
        setTargetUrl("https://enalink.sa");
        setButtonText("زيارة المنصة واستكشاف الخدمات");
      } else {
        setCampaignName("رسالة إدارية مخصصة");
      }
    }
  };

  const handleSendCampaign = async (isTestMode = false) => {
    const audience = isTestMode ? "test" : targetAudience;

    if (isTestMode && (!testEmail || !testEmail.includes("@"))) {
      toast.error("يرجى كتابة بريد إلكتروني صالح للتجربة");
      return;
    }

    if (!campaignName.trim()) {
      toast.error("يرجى إدخال اسم الحملة");
      return;
    }

    setSending(true);
    setShowConfirmModal(false);

    try {
      const payload = {
        campaignName: isTestMode ? `[تجربة] ${campaignName}` : campaignName,
        template,
        targetAudience: audience,
        testEmail: isTestMode ? testEmail : undefined,
        discountCode: selectedDiscountCode,
        discountPercentage: Number(discountPercentage) || 30,
        customTitle: customTitle.trim() || undefined,
        customMessage: customMessage.trim() || undefined,
        targetUrl: targetUrl.trim() || "https://enalink.sa",
        buttonText: buttonText.trim() || undefined,
      };

      const result = await triggerEmailCampaign(payload);

      toast.success(result.message || "تم إرسال الحملة بنجاح! 🚀");
      loadData();
    } catch (err) {
      toast.error(err.message || "حدث خطأ أثناء إرسال الحملة");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-linear-to-br from-main to-primary rounded-xl flex items-center justify-center text-white shadow-md shadow-main/20">
              <HiMail className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900">
                حملات البريد الإلكتروني الذكية (Resend)
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                تنشيط المستخدمين، إرسال العروض وأكواد الخصم، وزيادة طلب الخدمات في منصة إنالة.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPromoBannerModal(true)}
              className="px-4 py-2 text-sm font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors flex items-center gap-2"
            >
              <HiGift className="w-4 h-4 text-amber-600" />
              إعدادات البانر الترويجي
            </button>

            <button
              onClick={() => navigate("/admin/discount-codes")}
              className="px-4 py-2 text-sm font-bold text-main bg-main/10 hover:bg-main/20 rounded-xl transition-colors flex items-center gap-2"
            >
              <HiGift className="w-4 h-4" />
              إدارة أكواد الخصم
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <HiUsers className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-gray-400">إجمالي المشتركين</div>
              <div className="text-xl font-black text-gray-900">
                {userCounts.loading ? (
                  <span className="text-sm font-normal text-gray-400">جاري الحساب...</span>
                ) : (
                  `${userCounts.total} مستخدم`
                )}
              </div>
              <div className="text-xs text-gray-500">
                {userCounts.loading ? "..." : `${userCounts.sellers} بائع / ${userCounts.buyers} مشتري`}
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <HiSparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-gray-400">حصة Resend (شهري / يومي)</div>
                  <div className="text-lg font-black text-emerald-600">
                    {resendStats.loading ? (
                      "جاري التحديث..."
                    ) : (
                      `${resendStats.remaining.toLocaleString()} متبقية`
                    )}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-black px-2 py-0.5 rounded-md bg-emerald-100/70 text-emerald-800 shrink-0">
                {resendStats.loading ? "0%" : `${resendStats.percentageUsed}% مستهلك`}
              </span>
            </div>

            {/* Progress bar */}
            <div className="space-y-1.5">
              <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(2, resendStats.percentageUsed)}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-gray-500">
                <span>شهرياً: {resendStats.sentThisMonth} / {resendStats.monthlyLimit.toLocaleString()}</span>
                <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60 font-bold">
                  اليومي: {resendStats.sentToday} / {resendStats.dailyLimit} ({resendStats.dailyRemaining} متبقية اليوم)
                </span>
              </div>
            </div>

            {/* Renewal / Reset Dates */}
            <div className="pt-2 border-t border-gray-100/80 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-gray-400">
              <div className="flex items-center gap-1 text-gray-500">
                <HiClock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <span>تجديد اليومي: <strong className="text-gray-700">منتصف الليل (خلال ~{resendStats.hoursUntilDailyReset || 5} س)</strong></span>
              </div>
              <div className="flex items-center gap-1 text-gray-500">
                <span>تجديد الشهري: <strong className="text-gray-700">1 من كل شهر (خلال {resendStats.daysUntilMonthlyReset || 6} يوم)</strong></span>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <HiTrendingUp className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-gray-400">الحملات السابقة</div>
              <div className="text-xl font-black text-purple-600">
                {pastCampaigns.length} حملة
              </div>
              <div className="text-xs text-gray-500">سجل الإرسال موثق</div>
            </div>
          </div>
        </div>

        {/* Main Campaign Builder Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
          <div className="border-b border-gray-100 pb-4">
            <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
              <HiPaperAirplane className="w-5 h-5 text-main" />
              إنشاء وإطلاق حملة جديدة
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              اختر نوع القالب وحدد الفئة المستهدفة، ثم جرب الإرسال أولاً قبل إطلاق الحملة الجماعية.
            </p>
          </div>

          {/* Template Selection */}
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-3">
              1. اختر نوع قالب الحملة:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {TEMPLATES.map((tmpl) => {
                const isSelected = template === tmpl.id;
                return (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleTemplateChange(tmpl.id)}
                    className={`p-4 rounded-xl border text-right transition-all flex flex-col justify-between ${
                      isSelected
                        ? "border-main bg-main/5 ring-2 ring-main/20 shadow-sm"
                        : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-gray-900 mb-1">
                        {tmpl.name}
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed">
                        {tmpl.desc}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-main">
                        <HiCheckCircle className="w-3.5 h-3.5" />
                        القالب المختار
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Campaign Form Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Campaign Name */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                اسم الحملة (للسجلات الإدارية):
              </label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-main/20 focus:border-main text-sm"
                placeholder="مثال: حملة خصم المشترين لشهر أغسطس"
              />
            </div>

            {/* Target Audience */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                2. الفئة المستهدفة:
              </label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-main/20 focus:border-main text-sm bg-white"
              >
                <option value="buyers">
                  المشترون فقط ({userCounts.loading ? "..." : `${userCounts.buyers} مشتري`})
                </option>
                <option value="sellers">
                  البائعون فقط ({userCounts.loading ? "..." : `${userCounts.sellers} بائع`})
                </option>
                <option value="all">
                  جميع المستخدمين المسجلين ({userCounts.loading ? "..." : `${userCounts.total} مستخدم`})
                </option>
              </select>
            </div>

            {/* If special_offer -> Discount Code Details */}
            {template === "special_offer" && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    كود الخصم المرفق:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={selectedDiscountCode}
                      onChange={(e) => setSelectedDiscountCode(e.target.value.toUpperCase())}
                      className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-main/20 focus:border-main text-sm font-mono uppercase"
                      placeholder="WELCOME30"
                    />
                    {discountCodes.length > 0 && (
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            setSelectedDiscountCode(e.target.value);
                            const found = discountCodes.find((c) => c.code === e.target.value);
                            if (found && found.percentage) setDiscountPercentage(found.percentage);
                          }
                        }}
                        className="px-3 py-2 rounded-xl border border-gray-200 text-xs bg-gray-50"
                      >
                        <option value="">أكواد حالية</option>
                        {discountCodes.map((c) => (
                          <option key={c.id || c.code} value={c.code}>
                            {c.code} ({c.percentage}%)
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    نسبة الخصم (%):
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={discountPercentage}
                    onChange={(e) => setDiscountPercentage(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-main/20 focus:border-main text-sm"
                  />
                </div>
              </>
            )}

            {/* Custom Subject */}
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                عنوان رسالة الإيميل (اختياري — اتركه فارغاً للاعتماد على العنوان الافتراضي الجذاب):
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-main/20 focus:border-main text-sm"
                placeholder={
                  template === "special_offer"
                    ? `هدية خاصة لك من إنالة: كود خصم ${discountPercentage}% على جميع الخدمات! 🎁`
                    : template === "boost_sales"
                    ? "فرص جديدة لزيادة مبيعاتك على منصة إنالة! 💼🚀"
                    : "اشتقنا لتواجدك في منصة إنالة! اكتشف الجديد 🌟"
                }
              />
            </div>

            {/* Custom Message */}
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                نص الرسالة الإضافي (اختياري):
              </label>
              <textarea
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-main/20 focus:border-main text-sm"
                placeholder="أضف أي ملاحظة مخصصة ترغب في تضمينها داخل الرسالة..."
              />
            </div>

            {/* Target URL & Button */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                نص زر الإجراء (CTA):
              </label>
              <input
                type="text"
                value={buttonText}
                onChange={(e) => setButtonText(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-main/20 focus:border-main text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                رابط الزر (Target URL):
              </label>
              <input
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-main/20 focus:border-main text-sm"
                dir="ltr"
              />
            </div>
          </div>

          {/* Test & Action Controls */}
          <div className="border-t border-gray-100 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 bg-gray-50/70 -mx-6 -mb-6 p-6 rounded-b-2xl">
            {/* Test Send Box */}
            <div className="flex items-center gap-2 w-full md:w-auto">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="بريدك لتجربة الإرسال..."
                className="px-3.5 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-hidden focus:ring-2 focus:ring-main/20 w-full sm:w-64"
                dir="ltr"
              />
              <button
                type="button"
                disabled={sending}
                onClick={() => handleSendCampaign(true)}
                className="px-4 py-2 bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shadow-2xs disabled:opacity-50 flex items-center gap-1.5"
              >
                <HiEye className="w-3.5 h-3.5 text-main" />
                إرسال تجريبي لي 🧪
              </button>
            </div>

            {/* Final Action Buttons */}
            <div className="flex items-center gap-3 w-full md:w-auto justify-end">
              <button
                type="button"
                disabled={sending}
                onClick={() => setShowConfirmModal(true)}
                className="w-full sm:w-auto px-6 py-2.5 bg-linear-to-r from-main to-primary text-white rounded-xl text-sm font-black hover:opacity-95 transition-all shadow-md shadow-main/25 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {sending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    جاري الإرسال...
                  </>
                ) : (
                  <>
                    <HiPaperAirplane className="w-4 h-4" />
                    إطلاق الحملة الجماعية الآن 🚀
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Past Campaigns Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-gray-900 flex items-center gap-2">
              <HiClock className="w-5 h-5 text-gray-400" />
              سجل الحملات السابقة
            </h3>
            <button
              onClick={loadData}
              className="text-xs text-main hover:underline font-bold"
            >
              تحديث السجل
            </button>
          </div>

          {loadingPast ? (
            <div className="text-center py-8 text-sm text-gray-400">جاري تحميل السجل...</div>
          ) : pastCampaigns.length === 0 ? (
            <div className="text-center py-10 border-2 border-dashed border-gray-100 rounded-xl">
              <HiMail className="w-12 h-12 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500 font-medium">لم يتم إرسال أي حملات جماعية بعد.</p>
              <p className="text-xs text-gray-400 mt-1">ابدأ بإنشاء أول حملة تنشيط لتظهر نتائجها هنا.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400">
                    <th className="pb-3 font-bold">اسم الحملة</th>
                    <th className="pb-3 font-bold">القالب</th>
                    <th className="pb-3 font-bold">الفئة</th>
                    <th className="pb-3 font-bold">المستلمون</th>
                    <th className="pb-3 font-bold">النجاح</th>
                    <th className="pb-3 font-bold">التاريخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {pastCampaigns.map((camp) => (
                    <tr key={camp.id} className="hover:bg-gray-50/50">
                      <td className="py-3 font-bold text-gray-900">{camp.campaignName}</td>
                      <td className="py-3 text-gray-600">
                        {camp.template === "special_offer"
                          ? `كود خصم (${camp.discountCode || ""})`
                          : camp.template === "boost_sales"
                          ? "تحفيز البائعين"
                          : camp.template === "welcome_back"
                          ? "إعادة تنشيط"
                          : "مخصص"}
                      </td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-bold">
                          {camp.targetAudience === "buyers"
                            ? "المشترين"
                            : camp.targetAudience === "sellers"
                            ? "البائعين"
                            : "الجميع"}
                        </span>
                      </td>
                      <td className="py-3 font-semibold text-gray-800">{camp.totalRecipients || 0}</td>
                      <td className="py-3">
                        <span className="text-emerald-600 font-bold">
                          {camp.sentCount || 0} تم الإرسال
                        </span>
                        {camp.failedCount > 0 && (
                          <span className="text-red-500 font-bold mr-1">
                            ({camp.failedCount} فشل)
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-gray-500 font-medium">
                        {formatDate(camp.createdAt, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        }, "الآن")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-gray-100 text-right animate-modal-in">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <HiExclamation className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-black text-gray-900 text-center">
              تأكيد إطلاق الحملة الجماعية
            </h3>

            <p className="text-xs text-gray-600 leading-relaxed text-center">
              أنت على وشك إرسال رسائل بريد إلكتروني رسمية عبر خدمة Resend إلى{" "}
              <strong>
                {targetAudience === "buyers"
                  ? `جميع المشترين (${userCounts.buyers} مستخدم)`
                  : targetAudience === "sellers"
                  ? `جميع البائعين (${userCounts.sellers} مستخدم)`
                  : `جميع مستخدمي المنصة (${userCounts.total} مستخدم)`}
              </strong>
              .
            </p>

            <div className="bg-gray-50 rounded-xl p-3 text-xs space-y-1.5 text-gray-700">
              <div><strong>اسم الحملة:</strong> {campaignName}</div>
              <div><strong>نوع القالب:</strong> {template}</div>
              {template === "special_offer" && (
                <div><strong>كود الخصم:</strong> {selectedDiscountCode} ({discountPercentage}%)</div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => handleSendCampaign(false)}
                className="flex-1 py-2.5 bg-main hover:bg-main/90 text-white rounded-xl text-xs font-bold transition-colors shadow-md shadow-main/20"
              >
                نعم، ابدأ الإرسال الآن 🚀
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Promo Banner Settings Modal */}
      <AdminPromoBannerModal
        isOpen={showPromoBannerModal}
        onClose={() => setShowPromoBannerModal(false)}
      />
    </div>
  );
};

export default AdminCampaigns;
