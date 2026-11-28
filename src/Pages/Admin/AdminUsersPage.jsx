import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { isAdmin } from "../../utils/adminUtils";
import { supabase } from "../../lib/supabaseClient";
import { profileFromDb } from "../../services/profileMapper";
import { formatDate, parseDate } from "../../utils/dateUtils";
import {
  HiUsers,
  HiSearch,
  HiFilter,
  HiMail,
  HiPhone,
  HiCalendar,
  HiCheckCircle,
  HiXCircle,
  HiTrash,
  HiX,
  HiExclamation,
  HiUserAdd,
} from "react-icons/hi";
import { toast } from "react-toastify";
import SignUpForm from "../../Components/Auth/SignUpForm";
import { signUpWithEmailSecondary } from "../../services/authService";
import useLivePresenceStats from "../../hooks/useLivePresenceStats";
import LivePresenceStatsCard from "../../Components/Admin/LivePresenceStatsCard";

// Module-level cache for search users to prevent refetching Supabase on every keystroke
let cachedAllUsersForSearch = null;
let lastUsersFetchTime = 0;
const USERS_CACHE_DURATION = 3 * 60 * 1000; // 3 minutes cache

const invalidateAdminUsersSearchCache = () => {
  cachedAllUsersForSearch = null;
  lastUsersFetchTime = 0;
};

const normalizeArabic = (text) => {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u0652\u0640]/g, ""); // Remove Arabic diacritics and tatweel
};

const AdminUsersPage = ({ selectionMode = false, onUserSelect = null, filterType = null }) => {
  const { user, userData, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [filterStatus, setFilterStatus] = useState(filterType === "buyer" ? "buyers" : filterType === "seller" ? "sellers" : "all");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [isMoreLoading, setIsMoreLoading] = useState(false);
  const [totalUserCount, setTotalUserCount] = useState(0);
  const [allUsersCount, setAllUsersCount] = useState(0);
  const [adminUserIds, setAdminUserIds] = useState(new Set());
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Live presence and active online session stats (excluding admins)
  const {
    onlineUsersCount,
    onlineUserIds,
    dailyActiveUsersCount,
    dailyActiveUserIds,
    isUserOnline,
    loading: presenceLoading,
  } = useLivePresenceStats(adminUserIds);

  // Stable string keys to avoid infinite re-renders in useEffect deps.
  const currentOnlineKey = useMemo(() => {
    if (!onlineUserIds || onlineUserIds.size === 0) return "";
    return [...onlineUserIds].sort().join(",");
  }, [onlineUserIds]);

  const currentDailyKey = useMemo(() => {
    if (!dailyActiveUserIds || dailyActiveUserIds.size === 0) return "";
    return [...dailyActiveUserIds].sort().join(",");
  }, [dailyActiveUserIds]);

  const handleAdminAddUser = async (data, profileImageFile) => {
    try {
      await signUpWithEmailSecondary(data.email, data.password, {
        fullName: data.fullName,
        jobTitle: data.jobTitle,
        userType: data.userType,
        username: data.username,
        region: data.region,
        phoneNumber: data.phoneNumber,
        profileImageFile: profileImageFile || null,
        emailVerified: true,
        verificationStatus: "approved",
        verifiedIdentity: true,
        termsAccepted: true,
      });

      toast.success("تم إضافة المستخدم وتوثيقه بنجاح");
      setShowAddUserModal(false);
      invalidateAdminUsersSearchCache();
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      const errorMessage = typeof err === "string" ? err : err.message;
      throw errorMessage;
    }
  };

  // Check admin access (skip in selectionMode - parent handles auth)
  useEffect(() => {
    if (selectionMode) return;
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
  }, [user, userData, authLoading, selectionMode, navigate]);

  // Fetch total regular users count & admin IDs once (independent of filters) for stats card
  useEffect(() => {
    if (!user || !isAdmin(userData)) return;
    const fetchStatsMetadata = async () => {
      try {
        const [totalRes, adminRes] = await Promise.all([
          supabase.from("profiles").select("*", { count: "exact", head: true }),
          supabase.from("profiles").select("id").eq("role", "admin"),
        ]);
        const admins = new Set((adminRes.data || []).map((d) => d.id));
        setAdminUserIds(admins);
        const total = totalRes.count || 0;
        setAllUsersCount(Math.max(0, total - admins.size));
      } catch (e) {
        console.error("Error fetching total users count:", e);
      }
    };
    fetchStatsMetadata();
  }, [user, userData, refreshKey]);

  // Fetch users (Initial or when filter changes)
  useEffect(() => {
    if (!user || !isAdmin(userData)) return;

    const fetchInitialUsers = async () => {
      setLoading(true);
      setError(null);

      try {
        let queryBuilder = supabase
          .from("profiles")
          .select("*", { count: "exact" });

        if (filterStatus === "online") {
          const idsArray = Array.from(onlineUserIds);
          if (idsArray.length === 0) {
            setHasMore(false);
            setUsers([]);
            setFilteredUsers([]);
            setTotalUserCount(0);
            setPage(0);
            setLoading(false);
            return;
          }
          const slicedIds = idsArray.slice(0, 30);
          queryBuilder = queryBuilder.in("id", slicedIds);
        } else if (filterStatus === "daily") {
          const idsArray = Array.from(dailyActiveUserIds);
          if (idsArray.length === 0) {
            setHasMore(false);
            setUsers([]);
            setFilteredUsers([]);
            setTotalUserCount(0);
            setPage(0);
            setLoading(false);
            return;
          }
          const slicedIds = idsArray.slice(0, 30);
          queryBuilder = queryBuilder.in("id", slicedIds);
        } else if (filterStatus === "verified") {
          queryBuilder = queryBuilder.eq("verified_identity", true);
        } else if (filterStatus === "unverified") {
          queryBuilder = queryBuilder.eq("verified_identity", false);
        } else if (filterStatus === "admins") {
          queryBuilder = queryBuilder.eq("role", "admin");
        } else if (filterStatus === "sellers") {
          queryBuilder = queryBuilder.eq("user_type", "seller");
        } else if (filterStatus === "buyers") {
          queryBuilder = queryBuilder.eq("user_type", "buyer");
        }

        queryBuilder = queryBuilder
          .order("created_at", { ascending: false })
          .range(0, 14);

        const { data, count, error: fetchErr } = await queryBuilder;
        if (fetchErr) throw fetchErr;

        const total = count ?? 0;
        setTotalUserCount(total);

        const usersData = (data || []).map(profileFromDb);
        setPage(0);
        setHasMore(usersData.length === 15 && usersData.length < total);
        setUsers(usersData);
        setFilteredUsers(usersData);
      } catch (err) {
        console.error("Error fetching users:", err);
        setError("حدث خطأ أثناء تحميل بيانات المستخدمين");
      } finally {
        setLoading(false);
      }
    };

    fetchInitialUsers();
    // Using stable string keys instead of Sets to avoid infinite loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, userData, filterStatus, refreshKey, currentOnlineKey, currentDailyKey]);

  // Handle load more
  const handleLoadMore = async () => {
    if (isMoreLoading || !hasMore) return;

    setIsMoreLoading(true);
    try {
      const nextPage = page + 1;
      const from = nextPage * 15;
      const to = from + 14;

      let queryBuilder = supabase.from("profiles").select("*");

      if (filterStatus === "online") {
        const idsArray = Array.from(onlineUserIds);
        queryBuilder = queryBuilder.in("id", idsArray.slice(0, 30));
      } else if (filterStatus === "daily") {
        const idsArray = Array.from(dailyActiveUserIds);
        queryBuilder = queryBuilder.in("id", idsArray.slice(0, 30));
      } else if (filterStatus === "verified") {
        queryBuilder = queryBuilder.eq("verified_identity", true);
      } else if (filterStatus === "unverified") {
        queryBuilder = queryBuilder.eq("verified_identity", false);
      } else if (filterStatus === "admins") {
        queryBuilder = queryBuilder.eq("role", "admin");
      } else if (filterStatus === "sellers") {
        queryBuilder = queryBuilder.eq("user_type", "seller");
      } else if (filterStatus === "buyers") {
        queryBuilder = queryBuilder.eq("user_type", "buyer");
      }

      queryBuilder = queryBuilder
        .order("created_at", { ascending: false })
        .range(from, to);

      const { data, error: fetchErr } = await queryBuilder;
      if (fetchErr) throw fetchErr;

      const newUsers = (data || []).map(profileFromDb);
      if (newUsers.length === 0) {
        setHasMore(false);
        return;
      }

      setPage(nextPage);
      setHasMore(newUsers.length === 15);

      setUsers((prev) => [...prev, ...newUsers]);
      setFilteredUsers((prev) => [...prev, ...newUsers]);
    } catch (err) {
      console.error("Error loading more users:", err);
      toast.error("حدث خطأ أثناء تحميل المزيد من المستخدمين");
    } finally {
      setIsMoreLoading(false);
    }
  };

  // Handle Search & Filter across the entire user directory
  useEffect(() => {
    const trimmed = searchTerm.trim();

    // If search term is empty, use the current paginated users directly
    if (!trimmed) {
      setIsSearching(false);
      setFilteredUsers(users);
      return;
    }

    let isCancelled = false;

    const performSearch = async () => {
      setIsSearching(true);
      try {
        const now = Date.now();
        let allUsers = cachedAllUsersForSearch;

        // Fetch all users from Supabase if cache is missing or expired
        if (!allUsers || now - lastUsersFetchTime > USERS_CACHE_DURATION) {
          const { data, error: searchFetchErr } = await supabase
            .from("profiles")
            .select("*")
            .order("created_at", { ascending: false });
          if (searchFetchErr) throw searchFetchErr;
          allUsers = (data || []).map(profileFromDb);
          cachedAllUsersForSearch = allUsers;
          lastUsersFetchTime = now;
        }

        if (isCancelled) return;

        const normalizedQuery = normalizeArabic(trimmed);
        const keywords = normalizedQuery.split(/\s+/).filter(Boolean);

        const results = allUsers.filter((u) => {
          // Status filter check if applied
          if (filterStatus === "sellers" && u.userType !== "seller") return false;
          if (filterStatus === "buyers" && u.userType !== "buyer") return false;
          if (filterStatus === "verified" && !u.verifiedIdentity) return false;
          if (filterStatus === "unverified" && u.verifiedIdentity) return false;
          if (filterStatus === "admins" && u.role !== "admin") return false;
          if (filterStatus === "online" && !onlineUserIds.has(u.id)) return false;
          if (filterStatus === "daily" && !dailyActiveUserIds.has(u.id)) return false;

          // Search in all relevant user fields
          const searchable = [
            normalizeArabic(u.fullName || u.name || u.displayName || ""),
            normalizeArabic(u.username || ""),
            (u.email || "").toLowerCase(),
            (u.phoneNumber || "").replace(/\s+/g, ""),
          ].join(" ");

          return keywords.every((kw) => searchable.includes(kw));
        });

        // Sort results by createdAt descending
        results.sort((a, b) => (parseDate(b.createdAt)?.getTime() || 0) - (parseDate(a.createdAt)?.getTime() || 0));

        if (!isCancelled) {
          setFilteredUsers(results);
        }
      } catch (err) {
        console.error("Error searching users:", err);
      } finally {
        if (!isCancelled) {
          setIsSearching(false);
        }
      }
    };

    const timer = setTimeout(performSearch, 200);
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [searchTerm, users, filterStatus, currentOnlineKey, currentDailyKey, onlineUserIds, dailyActiveUserIds]);

  // Handle assigning user as admin
  const handleAssignAdmin = async (userId, userName) => {
    try {
      const { error: updErr } = await supabase
        .from("profiles")
        .update({
          role: "admin",
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (updErr) throw updErr;

      // Update local state directly instead of re-fetching everything
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userId ? { ...u, role: "admin" } : u))
      );
      setFilteredUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userId ? { ...u, role: "admin" } : u))
      );
      if (cachedAllUsersForSearch) {
        cachedAllUsersForSearch = cachedAllUsersForSearch.map((u) =>
          u.id === userId ? { ...u, role: "admin" } : u
        );
      }

      toast.success(`تم تعيين "${userName}" كمدير بنجاح`);
    } catch (error) {
      console.error("Error assigning admin:", error);
      toast.error("حدث خطأ أثناء تعيين المدير");
    }
  };

  // Handle demoting admin to regular user
  const handleDemoteAdmin = async (userId, userName) => {
    try {
      const { error: updErr } = await supabase
        .from("profiles")
        .update({
          role: "user",
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (updErr) throw updErr;

      // Update local state directly instead of re-fetching everything
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userId ? { ...u, role: "user" } : u))
      );
      setFilteredUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userId ? { ...u, role: "user" } : u))
      );
      if (cachedAllUsersForSearch) {
        cachedAllUsersForSearch = cachedAllUsersForSearch.map((u) =>
          u.id === userId ? { ...u, role: "user" } : u
        );
      }

      toast.success(`تم إعادة "${userName}" كمستخدم عادي بنجاح`);
    } catch (error) {
      console.error("Error demoting admin:", error);
      toast.error("حدث خطأ أثناء إعادة تعيين المستخدم");
    }
  };

  // Handle deleting user
  const handleDeleteUser = async () => {
    if (!userToDelete) return;

    setIsDeleting(true);
    try {
      const backendUrl =
        import.meta.env.VITE_BACKEND_URL ||
        import.meta.env.VITE_API_BASE_URL ||
        "https://backend-marketplaces.vercel.app";

      // 1. Delete user from backend (which cleans all tables using service_role + deletes from auth.users)
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.access_token) {
        try {
          const res = await fetch(`${backendUrl}/api/admin-delete-user`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ userId: userToDelete.id }),
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            console.warn("Backend admin-delete-user returned non-ok:", res.status, errData);
          }
        } catch (fetchErr) {
          console.warn("Backend admin-delete-user network error:", fetchErr);
        }
      }

      // 2. Fallback / direct cleanup from client if backend didn't clean everything
      await supabase.from("services").delete().eq("user_id", userToDelete.id);
      await supabase.from("favorites").delete().eq("user_id", userToDelete.id);
      await supabase.from("user_presence").delete().eq("user_id", userToDelete.id);
      await supabase.from("service_views").delete().eq("viewer_id", userToDelete.id);
      await supabase.from("email_verifications").delete().eq("user_id", userToDelete.id);
      await supabase.from("identity_verification_requests").delete().eq("user_id", userToDelete.id);
      await supabase.from("service_verification_requests").delete().eq("user_id", userToDelete.id);
      await supabase.from("chat_read_state").delete().eq("user_id", userToDelete.id);
      await supabase.from("messages").delete().eq("sender_id", userToDelete.id);
      await supabase.from("chats").delete().or(`buyer_id.eq.${userToDelete.id},seller_id.eq.${userToDelete.id}`);
      await supabase.from("reviews").delete().or(`buyer_id.eq.${userToDelete.id},seller_id.eq.${userToDelete.id}`);
      await supabase.from("withdraw_requests").delete().or(`user_id.eq.${userToDelete.id},seller_id.eq.${userToDelete.id}`);
      await supabase.from("problem_reports").delete().or(`buyer_id.eq.${userToDelete.id},seller_id.eq.${userToDelete.id}`);
      
      const { error: profErr } = await supabase
        .from("profiles")
        .delete()
        .eq("id", userToDelete.id);
      if (profErr) throw profErr;

      // Update local state
      setUsers((prevUsers) =>
        prevUsers.filter((u) => u.id !== userToDelete.id),
      );
      setFilteredUsers((prevUsers) =>
        prevUsers.filter((u) => u.id !== userToDelete.id),
      );
      if (cachedAllUsersForSearch) {
        cachedAllUsersForSearch = cachedAllUsersForSearch.filter(
          (u) => u.id !== userToDelete.id
        );
      }

      toast.success(`تم حذف حساب "${userToDelete.fullName}" وجميع خدماته بنجاح`, {
        position: "top-center",
        autoClose: 3000,
      });

      setShowDeleteModal(false);
      setUserToDelete(null);
    } catch (error) {
      console.error("Error deleting user and services:", error);
      toast.error("حدث خطأ أثناء حذف الحساب والخدمات", {
        position: "top-center",
        autoClose: 3000,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Show loading state
  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-main mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">
            جاري تحميل بيانات المستخدمين...
          </p>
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
            onClick={() => setRefreshKey((prev) => prev + 1)}
            className="px-6 py-3 bg-main text-white rounded-lg hover:bg-main-muted transition-colors duration-200 shadow-md shadow-main/20"
          >
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  const getFilterText = () => {
    if (searchTerm.trim()) {
      return `نتائج البحث عن "${searchTerm.trim()}" (${filteredUsers.length} مستخدم)`;
    }
    switch (filterStatus) {
      case "verified":
        return `إجمالي ${totalUserCount} مستخدم موثق`;
      case "unverified":
        return `إجمالي ${totalUserCount} مستخدم غير موثق`;
      case "admins":
        return `إجمالي ${totalUserCount} مدير`;
      case "sellers":
        return `إجمالي ${totalUserCount} مقدم خدمة`;
      case "buyers":
        return `إجمالي ${totalUserCount} طالب خدمة`;
      default:
        return `إجمالي ${totalUserCount} مستخدم`;
    }
  };

  return (
    <div className={selectionMode ? "" : "min-h-screen bg-linear-to-br from-gray-50 to-gray-100"}>
      {/* Header - hidden in selectionMode */}
      {!selectionMode && (
      <div
        className="bg-white shadow-sm border-b border-gray-200 animate-fade-down"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                جميع المستخدمين
              </h1>
              <p className="text-gray-600 mt-1">
                {getFilterText()}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowAddUserModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-main text-white rounded-lg hover:bg-main-muted transition-colors shadow-sm font-medium"
              >
                <HiUserAdd className="w-5 h-5" />
                إضافة مستخدم
              </button>
              <div className="flex items-center gap-3 border-r-2 border-gray-200 pr-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {userData?.fullName}
                  </p>
                  <p className="text-xs text-gray-500">مدير النظام</p>
                </div>
                {Boolean(userData?.profileImageUrl || userData?.profileImageBase64 || userData?.profilePicture || userData?.photoURL) && (
                  <img
                    src={userData?.profileImageUrl || userData?.profileImageBase64 || userData?.profilePicture || userData?.photoURL}
                    alt="Admin"
                    loading="lazy"
                    className="w-12 h-12 rounded-full object-cover border-2 border-main/20"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Live Presence Statistics Banner */}
      {!selectionMode && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <LivePresenceStatsCard
            onlineCount={onlineUsersCount}
            dailyActiveCount={dailyActiveUsersCount}
            totalUsers={allUsersCount}
            loading={presenceLoading}
          />
        </div>
      )}

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                {isSearching ? (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-5 h-5 border-2 border-main border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : (
                  <HiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                )}
                <input
                  type="text"
                  placeholder="البحث بالاسم، اسم المستخدم، البريد، أو رقم الهاتف..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pr-10 pl-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-main focus:border-main outline-none text-sm transition-all"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
                    title="مسح البحث"
                  >
                    <HiX className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Filter */}
            <div className="md:w-64">
              <div className="relative">
                <HiFilter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-main focus:border-main outline-none appearance-none font-medium"
                >
                  <option value="all">جميع المستخدمين</option>
                  <option value="online">🟢 النشطين الآن ({onlineUsersCount})</option>
                  <option value="daily">📅 النشطين اليوم ({dailyActiveUsersCount})</option>
                  <option value="sellers">مقدمي الخدمات</option>
                  <option value="buyers">طالبي الخدمات</option>
                  <option value="verified">الموثقون</option>
                  <option value="unverified">غير الموثقين</option>
                  <option value="admins">المديرون</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    المستخدم
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    البريد الإلكتروني
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    رقم الهاتف
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    نوع المستخدم
                  </th>
                  {!selectionMode && (
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الدور
                  </th>
                  )}
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    حالة التوثيق
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    تاريخ التسجيل
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {selectionMode ? "اختيار" : "خيارات"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredUsers.map((user, index) => (
                  <tr
                    key={user.id}
                    className="hover:bg-gray-50 transition-colors cursor-pointer animate-fade-in"
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <td
                      className="px-6 py-4 whitespace-nowrap"
                      onClick={() => {
                        if (selectionMode && onUserSelect) { onUserSelect(user); }
                        else if (user.username) { navigate(`/user/${user.username}`); }
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative shrink-0">
                          {user.profileImageUrl || user.profileImageBase64 || user.profilePicture || user.photoURL ? (
                            <img
                              src={user.profileImageUrl || user.profileImageBase64 || user.profilePicture || user.photoURL}
                              alt={user.fullName}
                              loading="lazy"
                              className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                              onError={(e) => {
                                // If image fails to load, replace with text fallback
                                e.currentTarget.style.display = "none";
                                if (e.currentTarget.nextSibling) {
                                  e.currentTarget.nextSibling.style.display = "flex";
                                }
                              }}
                            />
                          ) : null}
                          <div
                            className="w-10 h-10 rounded-full bg-main-soft flex items-center justify-center text-main font-bold"
                            style={{
                              display: user.profileImageUrl || user.profileImageBase64 || user.profilePicture || user.photoURL
                                ? "none"
                                : "flex",
                            }}
                          >
                            {user.fullName?.charAt(0)?.toUpperCase() || "?"}
                          </div>

                          {/* Online Green Indicator Lamp */}
                          {isUserOnline(user.id) ? (
                            <span
                              className="absolute bottom-0 right-0 flex h-3.5 w-3.5"
                              title="متصل الآن"
                            >
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-white shadow-xs" />
                            </span>
                          ) : (
                            <span
                              className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-slate-300 border-2 border-white"
                              title="غير متصل"
                            />
                          )}
                        </div>

                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {user.fullName || "غير محدد"}
                          </div>
                          <div className="text-xs text-gray-500">
                            {user.username ? `@${user.username}` : `ID: ${user.id?.slice(0, 8)}...`}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <HiMail className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {user.email || "غير محدد"}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <HiPhone className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-900" dir="ltr">
                          {user.phoneNumber || "غير محدد"}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          user.userType === "seller"
                            ? "bg-green-100 text-green-800"
                            : "bg-main-soft text-main"
                        }`}
                      >
                        {user.userType === "seller" ? "مقدم خدمة" : "طالب خدمة"}
                      </span>
                    </td>
                    {!selectionMode && (
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            user.role === "admin"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {user.role === "admin" ? "مدير" : "مستخدم"}
                        </span>
                        {user.role !== "admin" && (
                          <button
                            onClick={() =>
                              handleAssignAdmin(user.id, user.fullName)
                            }
                            className="px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors font-bold"
                          >
                            تعيين كمدير
                          </button>
                        )}
                        {user.role === "admin" && (
                          <button
                            onClick={() =>
                              handleDemoteAdmin(user.id, user.fullName)
                            }
                            className="px-2 py-1 text-xs bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                          >
                            إعادة كمستخدم
                          </button>
                        )}
                      </div>
                    </td>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {user.verifiedIdentity ? (
                          <>
                            <HiCheckCircle className="w-5 h-5 text-green-500" />
                            <span className="text-sm font-medium text-green-600">
                              موثق
                            </span>
                          </>
                        ) : (
                          <>
                            <HiXCircle className="w-5 h-5 text-red-500" />
                            <span className="text-sm font-medium text-red-600">
                              غير موثق
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <HiCalendar className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {formatDate(user.createdAt, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          }, "غير محدد")}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {selectionMode ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onUserSelect && onUserSelect(user);
                          }}
                          className="px-4 py-1.5 text-xs bg-main text-white rounded-lg hover:bg-main-muted transition-colors font-bold"
                        >
                          اختيار
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setUserToDelete(user);
                            setShowDeleteModal(true);
                          }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                          title="حذف الحساب"
                        >
                          <HiTrash className="w-5 h-5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredUsers.length === 0 && !isSearching && (
              <div className="text-center py-12">
                <HiUsers className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">
                  {searchTerm.trim()
                    ? `لا يوجد مستخدمون يطابقون "${searchTerm.trim()}"`
                    : "لا يوجد مستخدمون مطابقون للبحث"}
                </p>
                {searchTerm.trim() && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="mt-3 text-sm text-main hover:underline font-medium"
                  >
                    مسح البحث وعرض جميع المستخدمين
                  </button>
                )}
              </div>
            )}

            {isSearching && filteredUsers.length === 0 && (
              <div className="text-center py-12">
                <div className="w-10 h-10 border-4 border-main border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-500 text-sm">جاري البحث في قاعدة البيانات...</p>
              </div>
            )}
          </div>

          {/* Pagination / Load More */}
          {hasMore && !searchTerm && (
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-center">
              <button
                onClick={handleLoadMore}
                disabled={isMoreLoading}
                className="px-6 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors shadow-sm text-sm font-medium flex items-center gap-2 disabled:opacity-50"
              >
                {isMoreLoading ? (
                  <div className="w-4 h-4 border-2 border-main border-t-transparent rounded-full animate-spin"></div>
                ) : null}
                {isMoreLoading ? "جاري التحميل..." : "تحميل المزيد من المستخدمين"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Add User Modal - hidden in selectionMode */}
      {!selectionMode && (
      <>
      {/* Add User Modal */}
      {showAddUserModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          onClick={() => setShowAddUserModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8 overflow-hidden animate-modal-in flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
          >
            <div className="flex items-center justify-between p-6 border-b border-gray-100 shrink-0">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <HiUserAdd className="w-6 h-6 text-main" />
                إضافة مستخدم جديد
              </h3>
              <button 
                onClick={() => setShowAddUserModal(false)} 
                className="p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 rounded-lg transition-colors"
              >
                <HiX className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <SignUpForm 
                onSubmit={handleAdminAddUser}
                submitButtonText="إضافة المستخدم"
                hideTerms={true}
                hideLoginLink={true}
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => !isDeleting && setShowDeleteModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
              <div className="p-6">
                <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
                  <HiExclamation className="w-6 h-6 text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-center text-gray-900 mb-2">
                  تأكيد حذف الحساب
                </h3>
                <p className="text-center text-gray-600 mb-6">
                  هل أنت متأكد من رغبتك في حذف حساب{" "}
                  <span className="font-bold text-gray-900">
                    "{userToDelete?.fullName}"
                  </span>
                  ؟ هذا الإجراء لا يمكن التراجع عنه وسيؤدي لحذف جميع بياناته.
                </p>

                <div className="flex gap-3">
                  <button
                    disabled={isDeleting}
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    إلغاء
                  </button>
                  <button
                    disabled={isDeleting}
                    onClick={handleDeleteUser}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isDeleting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        جاري الحذف...
                      </>
                    ) : (
                      "حذف الحساب"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
      )}
    </div>
  );
};

export default AdminUsersPage;
