import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import LockResetIcon from "@mui/icons-material/LockReset";
import LockIcon from "@mui/icons-material/Lock";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import AuthCard from "../../Components/Auth/AuthCard";
import AuthInput from "../../Components/Auth/AuthInput";
import AuthButton from "../../Components/Auth/AuthButton";
import FormError from "../../Components/Auth/FormError";
import SEO from "../../Components/SEO/SEO";
import { updatePassword } from "../../services/authService";
import { supabase } from "../../lib/supabaseClient";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [hasValidSession, setHasValidSession] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const newPassword = watch("newPassword");

  useEffect(() => {
    let isMounted = true;

    // Check if recovery session is established or if tokens exist in URL hash
    const checkSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session) {
          if (isMounted) {
            setHasValidSession(true);
            setCheckingSession(false);
          }
          return;
        }

        // Supabase hash fragment check
        const hash = window.location.hash;
        if (hash && (hash.includes("type=recovery") || hash.includes("access_token"))) {
          if (isMounted) {
            setHasValidSession(true);
            setCheckingSession(false);
          }
          return;
        }

        // Wait a brief moment for Supabase client to parse the URL hash
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
          if (!isMounted) return;
          if (event === "PASSWORD_RECOVERY" || session) {
            setHasValidSession(true);
            setCheckingSession(false);
          }
        });

        // Set a fallback timeout if no session was found
        const timer = setTimeout(() => {
          if (isMounted) {
            setCheckingSession(false);
          }
        }, 1500);

        return () => {
          subscription.unsubscribe();
          clearTimeout(timer);
        };
      } catch (err) {
        if (isMounted) {
          console.error("Session check error:", err);
          setCheckingSession(false);
        }
      }
    };

    checkSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      setError("");

      await updatePassword(data.newPassword);

      setSuccess(true);
    } catch (err) {
      console.error("Reset password error:", err);
      const msg =
        err.message ||
        "حدث خطأ أثناء إعادة تعيين كلمة المرور. يرجى المحاولة مرة أخرى أو طلب رابط جديد.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-background flex items-center justify-center p-4"
      dir="rtl"
    >
      <SEO
        title="تعيين كلمة مرور جديدة | منصة إنالة"
        description="صفحة تعيين كلمة مرور جديدة لحسابك في منصة إنالة."
        canonicalUrl="/auth/reset-password"
        noIndex={true}
      />
      <AuthCard>
        <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
          <LockResetIcon className="w-6 h-6" />
        </div>

        <h1 className="text-2xl font-bold text-center mb-2 text-foreground">
          تعيين كلمة مرور جديدة
        </h1>

        {checkingSession ? (
          <div className="py-8 text-center">
            <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-sm text-foreground-soft">
              جارٍ التحقق من صلاحية الرابط...
            </p>
          </div>
        ) : !hasValidSession && !success ? (
          <div className="text-center py-4">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <ErrorOutlineIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-1">
              الرابط غير صالح أو منتهي الصلاحية
            </h3>
            <p className="text-xs md:text-sm text-gray-600 leading-relaxed mb-6">
              يبدو أن رابط إعادة تعيين كلمة المرور قد انتهت صلاحيته أو تم استخدامه من قبل.
            </p>
            <Link
              to="/auth/forget-password"
              className="inline-block px-5 py-2.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover transition-colors shadow-sm"
            >
              طلب رابط جديد
            </Link>
          </div>
        ) : success ? (
          <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircleIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-emerald-900 mb-1">
              تم تعيين كلمة المرور بنجاح!
            </h3>
            <p className="text-xs md:text-sm text-emerald-800 leading-relaxed mb-4">
              يمكنك الآن تسجيل الدخول إلى حسابك باستخدام كلمة المرور الجديدة.
            </p>
            <button
              onClick={() => navigate("/auth/signin")}
              className="w-full py-2.5 px-4 bg-emerald-600 text-white rounded-lg font-medium text-sm hover:bg-emerald-700 transition-colors shadow-sm"
            >
              الانتقال إلى تسجيل الدخول
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-foreground-soft text-center mb-6">
              أدخل كلمة المرور الجديدة لحسابك وتأكد من حفظها في مكان آمن.
            </p>

            {error && <FormError message={error} />}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <AuthInput
                id="newPassword"
                label="كلمة المرور الجديدة"
                type="password"
                icon={<LockIcon className="w-5 h-5" />}
                error={errors.newPassword?.message}
                register={register("newPassword", {
                  required: "كلمة المرور مطلوبة",
                  minLength: {
                    value: 6,
                    message: "يجب أن تكون كلمة المرور 6 أحرف على الأقل",
                  },
                })}
                autoComplete="new-password"
              />

              <AuthInput
                id="confirmPassword"
                label="تأكيد كلمة المرور الجديدة"
                type="password"
                icon={<LockIcon className="w-5 h-5" />}
                error={errors.confirmPassword?.message}
                register={register("confirmPassword", {
                  required: "يرجى تأكيد كلمة المرور",
                  validate: (val) =>
                    val === newPassword || "كلمتا المرور غير متطابقتين",
                })}
                autoComplete="new-password"
              />

              <AuthButton type="submit" loading={loading} fullWidth>
                حفظ كلمة المرور الجديدة
              </AuthButton>
            </form>
          </>
        )}

        <div className="mt-6 text-center">
          <Link
            to="/auth/signin"
            className="text-sm text-primary hover:underline font-medium"
          >
            العودة إلى تسجيل الدخول
          </Link>
        </div>
      </AuthCard>
    </div>
  );
};

export default ResetPassword;
