import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  CheckCircle,
  ErrorOutline,
  Mail,
  ArrowForward,
  VerifiedUser,
} from "@mui/icons-material";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabaseClient";

/**
 * VerifyEmail Page
 * Verifies email verification tokens.
 * Upon successful verification, automatically routes user directly to the identity verification step.
 */
const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState("loading"); // "loading" | "success" | "error"
  const [message, setMessage] = useState("");
  const [verifiedUserInfo, setVerifiedUserInfo] = useState(null);
  const navigate = useNavigate();
  const { user, userData } = useAuth();

  // Target navigation handler for Identity Verification step
  const handleProceedToIdentity = useCallback(
    async (overrideUser = null) => {
      const uInfo = overrideUser || verifiedUserInfo;
      let activeUser = user;
      if (!activeUser) {
        try {
          const { data } = await supabase.auth.getSession();
          activeUser = data?.session?.user || null;
        } catch {
          activeUser = null;
        }
      }

      if (!activeUser) {
        const emailParam = uInfo?.email
          ? `&email=${encodeURIComponent(uInfo.email)}`
          : "";
        navigate(
          `/auth/signin?verified=true&redirect=verify-identity${emailParam}`,
          { replace: true },
        );
        return;
      }

      const targetUsername =
        userData?.username ||
        uInfo?.username ||
        user?.displayName ||
        uInfo?.id ||
        activeUser?.id ||
        user?.uid;

      if (targetUsername) {
        navigate(`/user/${targetUsername}?verify=identity`, { replace: true });
      } else {
        navigate("/auth/signin?verified=true&redirect=verify-identity", {
          replace: true,
        });
      }
    },
    [userData, verifiedUserInfo, user, navigate],
  );

  useEffect(() => {
    let timerId;
    const verifyToken = async () => {
      if (!token) {
        setStatus("error");
        setMessage("رابط التحقق غير صالح أو مفقود.");
        return;
      }

      try {
        const backendUrl =
          import.meta.env.VITE_BACKEND_URL ||
          "https://backend-marketplaces.vercel.app";
        const response = await axios.get(
          `${backendUrl}/api/verify-email?token=${token}`,
        );
        if (response.status === 200) {
          setStatus("success");
          setMessage("تم التحقق من بريدك الإلكتروني بنجاح.");
          let verifiedUser = response.data?.user || null;

          if (!verifiedUser && token) {
            try {
              const { data: vRecord } = await supabase
                .from("email_verifications")
                .select("user_id")
                .eq("token", token)
                .maybeSingle();

              if (vRecord?.user_id) {
                const { data: p } = await supabase
                  .from("profiles")
                  .select("id, username, email, full_name, user_type")
                  .eq("id", vRecord.user_id)
                  .maybeSingle();
                if (p) verifiedUser = p;
              }
            } catch (fallbackErr) {
              console.warn("Fallback profile fetch failed:", fallbackErr);
            }
          }

          if (verifiedUser) {
            setVerifiedUserInfo(verifiedUser);
          }
          // Fast auto-redirect to identity verification modal
          timerId = setTimeout(() => {
            handleProceedToIdentity(verifiedUser);
          }, 1200);
        }
      } catch (error) {
        console.error("Verification error:", error);
        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            "رابط التحقق غير صالح أو منتهي الصلاحية.",
        );
      }
    };

    verifyToken();
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [token, handleProceedToIdentity]);

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12"
      dir="rtl"
    >
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center border border-gray-100 animate-fadeIn">
        <div className="mb-6">
          <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
            {status === "success" ? (
              <VerifiedUser className="text-[#0e3359]" style={{ fontSize: 42 }} />
            ) : (
              <Mail className="text-[#0e3359]" style={{ fontSize: 40 }} />
            )}
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            {status === "success"
              ? "تم تأكيد البريد الإلكتروني"
              : "التحقق من البريد الإلكتروني"}
          </h1>
        </div>

        {status === "loading" && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex justify-center">
              <div className="w-12 h-12 border-4 border-[#0e3359]/20 border-t-[#0e3359] rounded-full animate-spin" />
            </div>
            <p className="text-gray-600 font-medium">
              جاري التحقق من الرمز، يرجى الانتظار...
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col items-center">
              <CheckCircle
                className="text-emerald-500 mb-2"
                style={{ fontSize: 60 }}
              />
              <p className="text-gray-800 font-bold text-lg">{message}</p>
              <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                جارٍ نقلك تلقائياً لخطوة{" "}
                <span className="font-bold text-[#0e3359]">
                  توثيق الهوية والتراخيص
                </span>...
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleProceedToIdentity()}
              className="w-full flex items-center justify-center gap-2 bg-[#0e3359] hover:bg-[#184674] text-white py-3.5 px-6 rounded-xl font-bold text-sm transition-all shadow-md shadow-[#0e3359]/20 hover:shadow-lg active:scale-98 cursor-pointer"
            >
              <span>المتابعة لتوثيق الهوية الآن</span>
              <ArrowForward className="rotate-180" fontSize="small" />
            </button>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col items-center">
              <ErrorOutline
                className="text-red-500 mb-2"
                style={{ fontSize: 60 }}
              />
              <p className="text-red-600 font-medium text-lg">{message}</p>
            </div>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="w-full bg-[#0e3359] hover:bg-[#184674] text-white py-3 px-6 rounded-xl font-bold transition-all shadow-md shadow-[#0e3359]/20"
              >
                العودة للرئيسية
              </button>
              <p className="text-sm text-gray-500">
                إذا كنت تواجه مشكلة، يرجى طلب رابط تحقق جديد من صفحة حسابك.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
