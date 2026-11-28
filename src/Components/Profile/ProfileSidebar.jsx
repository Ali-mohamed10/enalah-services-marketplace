import { useState, useEffect } from "react";
import {
  Edit,
  LocationOn,
  CalendarToday,
  CheckCircle,
  AddCircle,
  ShoppingBag,
  Info,
  DeleteForever,
  HourglassEmpty,
} from "@mui/icons-material";
import EditProfileModal from "./EditProfileModal";
import DeleteAccountModal from "./DeleteAccountModal";
import CompleteProfileModal from "./CompleteProfileModel";
import { useAuth } from "../../context/AuthContext";
import { chatService } from "../../services/chatService";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Message } from "@mui/icons-material";
import { toast } from "react-toastify";
import OnlineStatusIndicator from "../Chat/OnlineStatusIndicator";
import { supabase } from "../../lib/supabaseClient";
import EmailVerificationSection from "./EmailVerificationSection";
import { isAdmin } from "../../utils/adminUtils";
import { useUserOnlineStatus } from "../../hooks/useUserOnlineStatus";
import adminBadge from "../../assets/imgs/admin-logo.webp";
import { trackContactSeller } from "../../utils/analytics";
import { parseDate, formatDate, formatTime } from "../../utils/dateUtils";

const ProfileSidebar = ({ user, isOwnProfile, onUpdateProfile }) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [successfulPurchases, setSuccessfulPurchases] = useState(0);
  const {
    user: currentUser,
    userData: currentUserData,
    deleteAccount,
  } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetUserId = user.id || user.uid || user.firebaseUid;
  const { isOnline: isRemoteOnline, lastChanged } = useUserOnlineStatus(targetUserId);
  const isOnline = isOwnProfile || isRemoteOnline;
  const lastSeenDate = parseDate(lastChanged) || parseDate(user.lastSeen) || parseDate(user.last_seen) || parseDate(user.updatedAt) || parseDate(user.createdAt);

  // Auto-open verification modal if directed from email verification
  useEffect(() => {
    const isVerificationTarget =
      searchParams.get("verify") === "identity" ||
      searchParams.get("completeProfile") === "true";

    const isOwner =
      isOwnProfile ||
      currentUser?.id === targetUserId ||
      currentUser?.uid === targetUserId ||
      currentUserData?.id === targetUserId ||
      (currentUserData?.username &&
        user?.username &&
        currentUserData.username.toLowerCase() ===
          user.username.toLowerCase());

    if (isVerificationTarget && isOwner) {
      setIsVerificationModalOpen(true);
    }
  }, [
    isOwnProfile,
    searchParams,
    currentUser,
    currentUserData,
    targetUserId,
    user?.username,
  ]);

  // Real-time listener for successfulPurchases counter
  useEffect(() => {
    const userId = user?.id || user?.uid;
    if (!userId) return;

    let channel;
    const load = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("successful_purchases")
        .eq("id", userId)
        .maybeSingle();
      setSuccessfulPurchases(data?.successful_purchases || 0);
    };
    load();
    channel = supabase
      .channel(`purchases:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${userId}`,
        },
        (payload) => {
          setSuccessfulPurchases(payload.new?.successful_purchases || 0);
        },
      )
      .subscribe();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [user?.id, user?.uid]);

  const handleSendMessage = () => {
    if (!currentUser) {
      toast.error("يجب تسجيل الدخول لإرسال الرسائل");
      navigate("/auth/signin");
      return;
    }

    const targetUserId = user.id || user.uid;
    if (currentUser.uid === targetUserId) {
      toast.error("لا يمكنك مراسلة نفسك");
      return;
    }

    const chatId = chatService.getChatId(currentUser.uid, targetUserId);

    // Track GA4 contact_seller Key Event
    trackContactSeller({ sellerId: targetUserId, source: "profile" });

    navigate(`/chat/${chatId}`);
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await deleteAccount();
      toast.success("تم حذف الحساب بنجاح");
      navigate("/");
    } catch (error) {
      console.error("Error deleting account:", error);

      // رسائل خطأ مخصصة
      if (error.code === "auth/requires-recent-login") {
        toast.error("يجب عليك تسجيل الدخول مرة أخرى قبل حذف الحساب");
      } else {
        toast.error("حدث خطأ أثناء حذف الحساب. يرجى المحاولة مرة أخرى");
      }
      setIsDeleting(false);
      setIsDeleteModalOpen(false);
    }
  };

  const handleProfileUpdate = (newData) => {
    // Local state update or refetch might be needed, but since we use user prop,
    // ensuring parent or context updates is key.
    // If 'user' prop comes from a real-time listener (which Profile.jsx does NOT seem to do fully real-time for main data, only sidebar does listener for purchases),
    // we might need to rely on the parent re-fetching or manually updating local state if user is state-based.
    if (onUpdateProfile) {
      onUpdateProfile(newData);
    }
  };

  return (
    <>
      <div
        className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 sticky top-24 animate-fadeIn"
      >
        <div className="flex flex-col items-center text-center">
          <div
            className="relative w-32 h-32 mb-4 hover:scale-105 transition-transform duration-300"
          >
            <div className="w-full h-full rounded-full overflow-hidden border-4 border-white shadow-lg">
              {user.profileImageUrl || user.profileImageBase64 ? (
                <img
                  src={user.profileImageUrl || user.profileImageBase64}
                  alt={
                    user.jobTitle
                      ? `${user.fullName || user.username} — ${user.jobTitle}`
                      : user.fullName || user.username || "صورة الملف الشخصي"
                  }
                  loading="lazy"
                  width={128}
                  height={128}
                  decoding="async"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full bg-main-soft flex items-center justify-center text-main text-4xl font-bold">
                  {user.fullName ? user.fullName.charAt(0).toUpperCase() : "?"}
                </div>
              )}
            </div>
            {/* Online Status Indicator */}
            <OnlineStatusIndicator userId={user.id || user.uid} size="lg" />
          </div>

          <h1 className="text-2xl font-bold text-gray-800 mb-1 flex items-center justify-center gap-2">
            {user.fullName || user.username}
            {isAdmin(user) && (
              <img
                src={adminBadge}
                alt=""
                className="w-6 h-6 object-contain"
                title="مسؤول النظام"
                loading="lazy"
              />
            )}
          </h1>
          {user.jobTitle ? (
            <p className="text-main font-medium text-sm mb-2">{user.jobTitle}</p>
          ) : (
            <p className="text-gray-600 font-medium mb-2">مستخدم على إنالة</p>
          )}
          {(isOwnProfile || isAdmin(currentUserData)) && (
            <>
              <p className="text-gray-500 text-sm mb-1">@{user.username}</p>
              <p className="text-gray-500 text-xs mb-1">{user.email}</p>
            </>
          )}
          <div className="inline-flex items-center gap-1 px-3 py-1 bg-main-soft text-main rounded-full text-xs font-medium mb-4">
            {user.userType === "seller" ? "مقدم خدمة" : "طالب خدمة"}
          </div>

          {/* Email Verification Section */}
          <EmailVerificationSection
            userId={user.id || user.uid}
            email={user.email}
            isOwnProfile={isOwnProfile}
          />

          {/* Seller Stats - Ratings */}
          {user.userType === "seller" && user.sellerStats && (
            <div className="w-full bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl p-4 mb-4 border border-yellow-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">
                  متوسط التقييم
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-2xl font-bold text-yellow-600">
                    {user.sellerStats.averageRating?.toFixed(1) || "0.0"}
                  </span>
                  <span className="text-yellow-600">⭐</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">عدد التقييمات</span>
                <span className="text-lg font-semibold text-gray-800">
                  {user.sellerStats.totalReviews || 0}
                </span>
              </div>
            </div>
          )}

          {/* Verification Status */}
          {user.verifiedIdentity ? (
            <div className="w-full text-sm bg-green-50 border border-green-200 rounded-lg p-3 mb-4 flex items-center justify-center gap-2 text-green-700 font-medium">
              <CheckCircle fontSize="small" />
              <span>الهوية موثقة</span>
            </div>
          ) : user.verificationStatus === "pending" ? (
            <div className="w-full text-sm bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 flex items-center justify-center gap-2 text-amber-700 font-medium">
              <HourglassEmpty fontSize="small" className="animate-spin-slow" />
              <span>طلب التوثيق قيد المراجعة</span>
            </div>
          ) : (
            isOwnProfile && (
              <button
                onClick={() => setIsVerificationModalOpen(true)}
                className="w-full text-sm bg-main-soft hover:bg-main-soft/80 text-main border border-main/20 rounded-lg p-3 mb-4 flex items-center justify-center gap-2 font-medium transition-colors"
              >
                <Info fontSize="small" />
                <span>إكمال الملف وتوثيق الهوية</span>
              </button>
            )
          )}

          {isOwnProfile && (
            <div className="w-full space-y-3 mb-6">
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="w-full flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-4 rounded-lg transition-colors"
              >
                <Edit fontSize="small" />
                <span>تعديل البروفايل</span>
              </button>

              <button
                onClick={() => {
                  if (user.userType === "seller" && !user.verifiedIdentity) {
                    toast.warning(
                      "يجب اكمال الملف وتوثيق الهوية أولاً قبل إضافة خدمة جديدة",
                    );
                    setIsVerificationModalOpen(true);
                  } else {
                    navigate("/service/create");
                  }
                }}
                className="w-full flex items-center justify-center gap-2 bg-main hover:bg-main-muted text-white py-2 px-4 rounded-lg transition-all shadow-md shadow-main/20 hover:shadow-lg hover:scale-[1.02]"
              >
                <AddCircle fontSize="small" />
                <span>إضافة خدمة جديدة</span>
              </button>

              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 py-2 px-4 rounded-lg transition-all border border-red-200 hover:border-red-300"
              >
                <DeleteForever fontSize="small" />
                <span>حذف الحساب نهائياً</span>
              </button>
            </div>
          )}

          {!isOwnProfile && (
            <div className="w-full mb-6">
              <button
                onClick={handleSendMessage}
                className="w-full flex items-center justify-center gap-2 bg-main hover:bg-main-muted text-white py-2 px-4 rounded-lg transition-all shadow-md shadow-main/20 hover:shadow-lg hover:scale-[1.02]"
              >
                <Message fontSize="small" />
                <span>إرسال رسالة</span>
              </button>
            </div>
          )}

          <div className="w-full border-t border-gray-100 pt-4 space-y-3 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <LocationOn fontSize="small" className="text-gray-400" />
              <span>{user.region || "غير محدد"}</span>
            </div>
            <div className="flex items-center gap-2">
              <CalendarToday fontSize="small" className="text-gray-400" />
              <span>
                عضو منذ{" "}
                {formatDate(user.createdAt, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                }, "غير محدد")}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  isOnline ? "bg-green-500" : "bg-gray-400"
                }`}
              ></div>
              <span className="text-gray-600">
                {isOnline ? (
                  "متصل الآن"
                ) : lastSeenDate ? (
                  <>
                    آخر ظهور:{" "}
                    {formatDate(lastSeenDate, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    - {formatTime(lastSeenDate)}
                  </>
                ) : (
                  "غير متصل"
                )}
              </span>
            </div>

            {/* Successful Purchases Counter */}
            {user.userType === "seller" && (
              <div className="flex items-center gap-2 group relative">
                <ShoppingBag fontSize="small" className="text-green-500" />
                <span className="font-semibold text-gray-700">
                  المشتريات الناجحة: {successfulPurchases}
                </span>
                <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block bg-gray-800 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap z-10 shadow-lg">
                  <div className="flex items-center gap-1">
                    <Info fontSize="inherit" />
                    <span>عدد الخدمات التي أكملها هذا البائع بنجاح</span>
                  </div>
                  <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800"></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        user={user}
        onSave={onUpdateProfile}
      />

      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
        isDeleting={isDeleting}
      />

      <CompleteProfileModal
        isOpen={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
        user={user}
        onUpdate={handleProfileUpdate}
      />
    </>
  );
};

export default ProfileSidebar;
