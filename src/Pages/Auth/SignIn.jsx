import { useState, useCallback } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import AuthCard from "../../Components/Auth/AuthCard";
import AuthInput from "../../Components/Auth/AuthInput";
import AuthButton from "../../Components/Auth/AuthButton";
import FormError from "../../Components/Auth/FormError";
import { signInWithEmail } from "../../services/authService";
import { mapSignInError } from "../../utils/firebaseErrors";
import SEO from "../../Components/SEO/SEO";
import { supabase } from "../../lib/supabaseClient";

const SignIn = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: searchParams.get("email") || "",
    },
  });

  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      setError("");

      const authResult = await signInWithEmail(data.email, data.password);
      const redirect = searchParams.get("redirect");

      if (redirect === "verify-identity") {
        const uid = authResult?.user?.id;
        if (uid) {
          const { data: p } = await supabase
            .from("profiles")
            .select("username")
            .eq("id", uid)
            .maybeSingle();
          const target = p?.username || uid;
          navigate(`/user/${target}?verify=identity`, { replace: true });
          return;
        }
      }

      // Redirect to home or dashboard
      navigate("/");
    } catch (err) {
      const errorMessage = mapSignInError(err);
      setError(errorMessage);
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
        title="تسجيل الدخول | منصة إنالة"
        description="سجل الدخول إلى حسابك في منصة إنالة للوصول إلى الخدمات الإدارية والمهنية الأفضل في السعودية."
        canonicalUrl="/auth/signin"
        noIndex={true}
      />
      <AuthCard>
        <h1 className="text-2xl font-bold text-center mb-6 text-foreground">
          تسجيل الدخول
        </h1>

        {searchParams.get("verified") === "true" && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm text-right">
            تم تأكيد بريدك الإلكتروني بنجاح! سجّل الدخول الآن لإكمال توثيق حسابك.
          </div>
        )}

        {error && <FormError message={error} />}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Email */}
          <AuthInput
            id="email"
            label="البريد الإلكتروني"
            type="email"
            icon={<EmailIcon className="w-5 h-5" />}
            error={errors.email?.message}
            register={register("email", {
              required: "البريد الإلكتروني مطلوب",
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: "صيغة البريد الإلكتروني غير صحيحة",
              },
            })}
            autoComplete="email"
          />

          {/* Password */}
          <div className="mb-4">
            <label
              htmlFor="password"
              className="block mb-1 text-sm font-medium text-foreground text-right"
            >
              كلمة المرور
            </label>
            <div className="relative flex items-center">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                dir="rtl"
                className={`w-full rounded-lg border px-10 py-2 text-sm bg-surface text-foreground placeholder:text-foreground-soft focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary ${
                  errors.password ? "border-danger" : "border-border-subtle"
                }`}
                autoComplete="current-password"
                {...register("password", {
                  required: "كلمة المرور مطلوبة",
                })}
              />
              <span className="absolute right-3 text-gray-500 flex items-center pointer-events-none">
                <LockIcon className="w-5 h-5" />
              </span>
              <button
                type="button"
                onClick={togglePasswordVisibility}
                className="absolute left-3 text-gray-500 hover:text-foreground transition-colors"
                aria-label={
                  showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                }
              >
                {showPassword ? (
                  <VisibilityOffIcon className="w-5 h-5" />
                ) : (
                  <VisibilityIcon className="w-5 h-5" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-danger text-right">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Remember Me & Forget Password */}
          <div className="flex items-center justify-between mb-4" dir="rtl">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-primary focus:ring-primary rounded"
              />
              <span className="text-sm text-foreground-soft">تذكرني</span>
            </label>
            <Link
              to="/auth/forget-password"
              className="text-sm text-primary hover:underline"
            >
              هل نسيت كلمة المرور؟
            </Link>
          </div>

          {/* Submit Button */}
          <AuthButton type="submit" loading={loading} fullWidth>
            تسجيل الدخول
          </AuthButton>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-foreground-soft">
            ليس لديك حساب؟{" "}
            <Link
              to="/auth/signup"
              className="text-primary hover:underline font-medium"
            >
              إنشاء حساب جديد
            </Link>
          </p>
        </div>
      </AuthCard>
    </div>
  );
};

export default SignIn;
