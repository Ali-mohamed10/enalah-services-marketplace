import { useState, useEffect, lazy, Suspense } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { isAdmin } from "../../utils/adminUtils";
import { supabase } from "../../lib/supabaseClient";
import StatsCard from "../../Components/Admin/StatsCard";
import ContactMessagesTable from "../../Components/Admin/ContactMessagesTable";
import CustomerNotesTable from "../../Components/Admin/CustomerNotesTable";

// Lazy load heavy chats table to keep dashboard initial load fast
const AdminAllChatsTable = lazy(() => import("../../Components/Admin/AdminAllChatsTable"));
import AdminPromoBannerModal from "../../Components/Admin/AdminPromoBannerModal";
import AdminFinancialSettingsModal from "../../Components/Admin/AdminFinancialSettingsModal";
import {
  HiUsers,
  HiShoppingBag,
  HiCurrencyDollar,
  HiCreditCard,
  HiClock,
  HiCheckCircle,
  HiXCircle,
  HiMail,
  HiExclamationCircle,
  HiDocumentText,
  HiCash,
  HiChat,
  HiPlusCircle,
  HiGift,
  HiAdjustments,
} from "react-icons/hi";
import useLivePresenceStats from "../../hooks/useLivePresenceStats";
import LivePresenceStatsCard from "../../Components/Admin/LivePresenceStatsCard";

const AdminDashboard = () => {
  const { user, userData, isLoading: authLoading } = useAuth();
  const [showPromoBannerModal, setShowPromoBannerModal] = useState(false);
  const [showFinancialSettingsModal, setShowFinancialSettingsModal] = useState(false);
  const navigate = useNavigate();

  const [adminUserIds, setAdminUserIds] = useState(new Set());
  const [regularUsersCount, setRegularUsersCount] = useState(0);

  // Real-time live presence stats (excluding admins)
  const {
    onlineUsersCount,
    dailyActiveUsersCount,
    loading: presenceLoading,
  } = useLivePresenceStats(adminUserIds);

  // State for statistics
  const [stats, setStats] = useState({
    totalUsers: 0,
    pendingVerifications: 0,
    totalServices: 0,
    totalSales: 0,
    totalRevenueWithTax: 0,
    totalSellersBalance: 0,
    totalPayouts: 0,
    inProgressOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    newMessages: 0,
    pendingProblemReports: 0,
    pendingWithdrawals: 0,
    totalChats: 0,
  });

  // State for contact messages
  const [contactMessages, setContactMessages] = useState([]);
  const [customerNotes, setCustomerNotes] = useState([]);
  const [loading, setLoading] = useState(true);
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

  // Fetch all dashboard data
  useEffect(() => {
    if (!user || !isAdmin(userData)) return;

    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);

      try {
        const countExact = async (table, filters = (q) => q) => {
          let q = supabase.from(table).select("*", { count: "exact", head: true });
          q = filters(q);
          const { count, error } = await q;
          if (error) throw error;
          return count || 0;
        };

        const [
          totalUsers,
          totalServices,
          pendingProblemReports,
          pendingVerifications,
          pendingWithdrawals,
          totalChats,
          inProgressOrders,
          completedOrders,
          cancelledOrders,
          contactMessagesResult,
          customerNotesResult,
          adminUsersResult,
          completedOrdersRows,
          profilesBalanceRows,
        ] = await Promise.all([
          countExact("profiles"),
          countExact("services"),
          countExact("problem_reports", (q) => q.eq("status", "pending")),
          countExact("profiles", (q) =>
            q.eq("verification_status", "pending"),
          ),
          countExact("withdraw_requests", (q) => q.eq("status", "pending")),
          countExact("chats"),
          countExact("orders", (q) =>
            q.in("status", ["in_progress", "paid"]),
          ),
          countExact("orders", (q) => q.eq("status", "completed")),
          countExact("orders", (q) => q.eq("status", "cancelled")),
          supabase
            .from("contact_messages")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(10),
          supabase
            .from("customer_notes")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(20),
          supabase.from("profiles").select("id").eq("role", "admin"),
          supabase
            .from("orders")
            .select("amount, total_amount, deferred_amount")
            .eq("status", "completed"),
          supabase.from("profiles").select("wallet_balance"),
        ]);

        const adminIds = new Set(
          (adminUsersResult.data || []).map((d) => d.id),
        );
        setAdminUserIds(adminIds);
        setRegularUsersCount(Math.max(0, totalUsers - adminIds.size));

        const completed = completedOrdersRows.data || [];
        const totalSales = completed.reduce(
          (s, o) => s + Number(o.amount || 0),
          0,
        );
        const totalTaxedRevenue = completed.reduce(
          (s, o) => s + Number(o.total_amount || 0),
          0,
        );
        const totalDeferredRevenue = completed.reduce(
          (s, o) => s + Number(o.deferred_amount || 0),
          0,
        );
        const totalSellersBalance = (profilesBalanceRows.data || []).reduce(
          (s, p) => s + Number(p.wallet_balance || 0),
          0,
        );

        const messages = (contactMessagesResult.data || []).map((row) => ({
          id: row.id,
          fullName: row.full_name,
          email: row.email,
          message: row.message,
          status: row.status,
          createdAt: row.created_at,
        }));

        const notes = (customerNotesResult.data || []).map((row) => ({
          id: row.id,
          fullName: row.full_name,
          email: row.email,
          message: row.message,
          type: row.type,
          status: row.status,
          createdAt: row.created_at,
        }));

        setStats({
          totalUsers,
          pendingVerifications,
          totalServices,
          totalSales,
          totalRevenueWithTax:
            totalTaxedRevenue + totalDeferredRevenue || totalSales || 0,
          totalSellersBalance,
          totalPayouts: 0,
          inProgressOrders,
          completedOrders,
          cancelledOrders,
          newMessages: messages.filter((msg) => msg.status === "pending")
            .length,
          pendingProblemReports,
          pendingWithdrawals,
          totalChats,
        });

        setContactMessages(messages);
        setCustomerNotes(notes);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setError("حدث خطأ أثناء تحميل البيانات");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user, userData]);

  // Show loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-main mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">جاري تحميل لوحة التحكم...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md text-center">
          <HiXCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">خطأ</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-main text-white rounded-lg hover:bg-main-muted transition-colors duration-200 shadow-md shadow-main/20"
          >
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 animate-fade-down">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                لوحة التحكم الإدارية
              </h1>
              <p className="text-gray-600 mt-1">
                مرحباً، {userData?.fullName || "المدير"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {userData?.fullName}
                </p>
                <p className="text-xs text-gray-500">مدير النظام</p>
              </div>
              {userData?.profileImageBase64 && (
                <img
                  src={userData.profileImageBase64}
                  alt="Admin"
                  loading="lazy"
                  className="w-12 h-12 rounded-full border-2 border-blue-500"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Live Presence Statistics Banner */}
        <LivePresenceStatsCard
          onlineCount={onlineUsersCount}
          dailyActiveCount={dailyActiveUsersCount}
          totalUsers={regularUsersCount || stats.totalUsers}
          loading={presenceLoading}
        />

        {/* Statistics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="إجمالي المستخدمين"
            value={stats.totalUsers}
            icon={HiUsers}
            color="blue"
            onClick={() => navigate("/admin/users")}
            loading={loading}
          />
          <StatsCard
            title="طلبات التوثيق"
            value={stats.pendingVerifications}
            icon={HiDocumentText}
            color="indigo"
            onClick={() => navigate("/admin/notifications?tab=verifications")}
            loading={loading}
          />
          <StatsCard
            title="طلبات سحب الرصيد"
            value={stats.pendingWithdrawals}
            icon={HiCash}
            color="orange"
            onClick={() => navigate("/admin/notifications")}
            loading={loading}
          />
          <StatsCard
            title="إجمالي الخدمات"
            value={stats.totalServices}
            icon={HiShoppingBag}
            color="green"
            onClick={() => navigate("/admin/services")}
            loading={loading}
          />
          <StatsCard
            title="إجمالي المبيعات"
            value={stats.totalSales}
            icon={HiCurrencyDollar}
            color="purple"
            suffix="ر.س"
            loading={loading}
          />
          <StatsCard
            title="إجمالي المبيعات (بالضريبة والدفع المؤجل)"
            value={stats.totalRevenueWithTax}
            icon={HiCreditCard}
            color="pink"
            suffix="ر.س"
            loading={loading}
          />
          <StatsCard
            title="إجمالي المحادثات"
            value={stats.totalChats}
            icon={HiChat}
            color="blue"
            onClick={() =>
              document
                .getElementById("all-chats-section")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            loading={loading}
          />
        </div>

        {/* Orders Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="طلبات قيد التنفيذ"
            value={stats.inProgressOrders}
            icon={HiClock}
            color="teal"
            onClick={() => navigate("/admin/ongoing-orders")}
            loading={loading}
          />
          <StatsCard
            title="طلبات مكتملة"
            value={stats.completedOrders}
            icon={HiCheckCircle}
            color="green"
            onClick={() => navigate("/admin/completed-orders")}
            loading={loading}
          />
          <StatsCard
            title="طلبات ملغاة"
            value={stats.cancelledOrders}
            icon={HiXCircle}
            color="red"
            onClick={() => navigate("/admin/cancelled-orders")}
            loading={loading}
          />
          <StatsCard
            title="رسائل جديدة"
            value={stats.newMessages}
            icon={HiMail}
            color="indigo"
            loading={loading}
          />
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Link
            to="/admin/notifications"
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-yellow-100 rounded-xl group-hover:bg-yellow-200 transition-colors">
                <HiClock className="w-8 h-8 text-yellow-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  طلبات الإلغاء
                </h3>
                <p className="text-gray-500 text-sm">
                  مراجعة طلبات إلغاء الطلبات
                </p>
              </div>
            </div>
          </Link>

          <Link
            to="/admin/notifications"
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all group relative"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-orange-100 rounded-xl group-hover:bg-orange-200 transition-colors">
                <HiExclamationCircle className="w-8 h-8 text-orange-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  بلاغات المشاكل
                </h3>
                <p className="text-gray-500 text-sm">
                  مراجعة البلاغات من مقدمي الخدمات
                </p>
              </div>
            </div>
            {!loading && stats.pendingProblemReports > 0 && (
              <span className="absolute top-4 left-4 px-2.5 py-1 bg-orange-500 text-white text-xs font-bold rounded-full animate-pulse">
                {stats.pendingProblemReports} جديد
              </span>
            )}
          </Link>

          <Link
            to="/admin/discount-codes"
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 rounded-xl group-hover:bg-purple-200 transition-colors">
                <HiCurrencyDollar className="w-8 h-8 text-purple-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">أكواد الخصم</h3>
                <p className="text-gray-500 text-sm">
                  إدارة أكواد الخصم وتخفيضات الأرباح
                </p>
              </div>
            </div>
          </Link>

          <Link
            to="/admin/campaigns"
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-xl group-hover:bg-blue-200 transition-colors">
                <HiMail className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">حملات البريد الذكية</h3>
                <p className="text-gray-500 text-sm">
                  إرسال عروض وأكواد الخصم عبر Resend
                </p>
              </div>
            </div>
          </Link>

          <Link
            to="/admin/create-order"
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-xl group-hover:bg-green-200 transition-colors">
                <HiPlusCircle className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">إنشاء طلب جديد</h3>
                <p className="text-gray-500 text-sm">
                  إنشاء طلب يدوياً لمقدم خدمة وطالب خدمة
                </p>
              </div>
            </div>
          </Link>

          {/* Promo Banner Settings Card */}
          <button
            type="button"
            onClick={() => setShowPromoBannerModal(true)}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all group text-right cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-100 rounded-xl group-hover:bg-amber-200 transition-colors">
                <HiGift className="w-8 h-8 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  بانر العروض الترويجية
                </h3>
                <p className="text-gray-500 text-sm">
                  تعديل الكود والخصم وتفعيل/إخفاء البانر
                </p>
              </div>
            </div>
          </button>

          {/* Financial Settings (Profit & VAT) Card */}
          <button
            type="button"
            onClick={() => setShowFinancialSettingsModal(true)}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all group text-right cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-emerald-100 rounded-xl group-hover:bg-emerald-200 transition-colors">
                <HiAdjustments className="w-8 h-8 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  العمولات والضرائب المالية
                </h3>
                <p className="text-gray-500 text-sm">
                  ضبط نسبة ربح المنصة وضريبة القيمة المضافة
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* Promo Banner Settings Modal */}
        <AdminPromoBannerModal
          isOpen={showPromoBannerModal}
          onClose={() => setShowPromoBannerModal(false)}
        />

        {/* Financial Settings Modal */}
        <AdminFinancialSettingsModal
          isOpen={showFinancialSettingsModal}
          onClose={() => setShowFinancialSettingsModal(false)}
          adminUid={user?.uid}
        />

        {/* Contact Messages Table */}
        <ContactMessagesTable messages={contactMessages} loading={loading} />

        {/* Customer Notes Table (Complaints & Suggestions) */}
        <CustomerNotesTable notes={customerNotes} loading={loading} />

        {/* All Platform Chats Table */}
        <div id="all-chats-section">
          <Suspense fallback={<div className="h-64 bg-white rounded-2xl animate-pulse border border-gray-100 mt-6" />}>
            <AdminAllChatsTable loading={loading} />
          </Suspense>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
