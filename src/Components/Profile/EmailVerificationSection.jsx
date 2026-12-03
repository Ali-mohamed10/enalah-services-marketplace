import { useState, useEffect } from "react";
import { CheckCircle, ErrorOutline, Mail, Refresh } from "@mui/icons-material";
import { supabase } from "../../lib/supabaseClient";
import { sendCustomEmailVerification } from "../../services/authService";
import { toast } from "react-toastify";

const EmailVerificationSection = ({
  userId,
  email: initialEmail,
  isOwnProfile,
  onVerified,
  initialVerified,
  initialCooldown = 0,
}) => {
  const [emailVerified, setEmailVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cooldown, setCooldown] = useState(initialCooldown);

  useEffect(() => {
    if (!userId) return;

    let channel;
    // When initialVerified is explicitly false (e.g. signup flow),
    // skip initial DB check — only listen for realtime changes
    const skipInitialCheck = initialVerified === false;

    const load = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("email_verified")
        .eq("id", userId)
        .maybeSingle();
      const isVerified = !!data?.email_verified;
      setEmailVerified(isVerified);
      if (isVerified && onVerified) onVerified();
    };

    if (!skipInitialCheck) {
      load();
    }

    channel = supabase
      .channel(`email-verify:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${userId}`,
        },
        (payload) => {
          const isVerified = !!payload.new?.email_verified;
          setEmailVerified(isVerified);
          if (isVerified && onVerified) onVerified();
        },
      )
      .subscribe();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [userId, onVerified, initialVerified]);

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendVerification = async () => {
    if (loading || cooldown > 0) return;

    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("يجب تسجيل الدخول لإرسال رابط التحقق.");
        setLoading(false);
        return;
      }

      await sendCustomEmailVerification(
        userId,
        initialEmail || user.email,
        user.user_metadata?.full_name || "",
      );

      toast.success(
        "تم إرسال رابط تأكيد البريد بنجاح. يرجى مراجعة بريدك الإلكتروني.",
      );
      setCooldown(60);
    } catch (error) {
      console.error("Error sending verification email:", error);
      const errorMessage =
        typeof error === "string"
          ? error
          : error.message || "حدث خطأ أثناء إرسال رابط التحقق.";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshStatus = async () => {
    if (refreshing || emailVerified) return;
    setRefreshing(true);
    try {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("email_verified")
        .eq("id", userId)
        .maybeSingle();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const isGoogle = user?.app_metadata?.provider === "google";
      const isVerified = !!profileData?.email_verified || isGoogle;

      if (isVerified) {
        if (!profileData?.email_verified) {
          await supabase
            .from("profiles")
            .update({ email_verified: true })
            .eq("id", userId);
        }
        setEmailVerified(true);
        toast.success("تم تأكيد البريد الإلكتروني بنجاح!");
        if (onVerified) onVerified();
      } else {
        toast.info("البريد الإلكتروني لم يتم تأكيده بعد.");
      }
    } catch (error) {
      console.error("Error refreshing status:", error);
      toast.error("حدث خطأ أثناء تحديث الحالة.");
    } finally {
      setRefreshing(false);
    }
  };

  if (!isOwnProfile && emailVerified) {
    return (
      <div className="flex items-center gap-1 text-green-600 text-xs font-medium">
        <CheckCircle style={{ fontSize: 14 }} />
        <span>بريد محقق</span>
      </div>
    );
  }

  if (!isOwnProfile) return null;

  return (
    <div className="w-full mt-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
      <div className="flex items-center flex-wrap justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 text-gray-700">
          <Mail fontSize="small" className="text-gray-400" />
          <span
            className="text-sm font-medium truncate max-w-[150px]"
            title={initialEmail}
          >
            {initialEmail}
          </span>
        </div>

        {emailVerified ? (
          <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full text-[11px] font-bold border border-emerald-100 shadow-sm animate-pulse-slow">
            <CheckCircle style={{ fontSize: 14 }} />
            <span>بريد محقق</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full text-[11px] font-bold border border-amber-100">
            <ErrorOutline style={{ fontSize: 14 }} />
            <span>غير محقق</span>
          </div>
        )}
      </div>

      {!emailVerified && (
        <div className="flex flex-wrap gap-2 mt-2">
          <button
            type="button"
            onClick={handleSendVerification}
            disabled={loading || cooldown > 0}
            className="flex-1 min-w-[120px] text-xs bg-primary text-white py-2 px-3 rounded-lg hover:opacity-90 disabled:opacity-50 transition-all font-medium"
          >
            {loading
              ? "جاري الإرسال..."
              : cooldown > 0
                ? `انتظر ${cooldown}ث`
                : "إرسال رابط التحقق"}
          </button>
          <button
            type="button"
            onClick={handleRefreshStatus}
            disabled={refreshing}
            className="text-xs bg-white border border-gray-200 text-gray-600 py-2 px-3 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-all flex items-center gap-1"
            title="تحديث الحالة"
          >
            <Refresh
              style={{
                fontSize: 16,
                animation: refreshing ? "spin 1s linear infinite" : "none",
              }}
            />
            تحديث
          </button>
        </div>
      )}
    </div>
  );
};

export default EmailVerificationSection;
