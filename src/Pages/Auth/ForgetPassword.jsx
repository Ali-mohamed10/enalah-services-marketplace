import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import EmailIcon from "@mui/icons-material/Email";
import AuthCard from "../../Components/Auth/AuthCard";
import AuthInput from "../../Components/Auth/AuthInput";
import AuthButton from "../../Components/Auth/AuthButton";
import FormError from "../../Components/Auth/FormError";
import { resetPassword } from "../../services/authService";
import { getAuthErrorMessageAr } from "../../utils/firebaseErrors";

import SEO from "../../Components/SEO/SEO";

const ForgetPassword = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      setError("");
      setSuccess(false);

      await resetPassword(data.email);

      setSuccess(true);
    } catch (err) {
      const errorMessage =
        typeof err === "string"
          ? err
          : err.message || getAuthErrorMessageAr(err);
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
        title="استعادة كلمة المرور | منصة إنالة"
        description="صفحة استعادة واسترجاع كلمة المرور لحسابك في منصة إنالة."
        canonicalUrl="/auth/forget-password"
        noIndex={true}
      />
      <AuthCard>
        <h1 className="text-2xl font-bold text-center mb-6 text-foreground">
          إعادة تعيين كلمة المرور
        </h1>

        {success ? (
          <div className="mb-4 p-5 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <EmailIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-emerald-900 mb-1">
              تم إرسال رابط إعادة التعيين
            </h3>
            <p className="text-xs md:text-sm text-emerald-800 leading-relaxed mb-3">
              تم إرسال رسالة إلى بريدك الإلكتروني تحتوي على رابط لتعيين كلمة مرور جديدة.
            </p>
            <p className="text-xs text-gray-500">
              💡 يرجى تفقد صندوق الوارد في بريدك الإلكتروني (الرابط صالح لمدة ساعة واحدة).
            </p>
          </div>
        ) : (
          <>
            <p className="text-sm text-foreground-soft text-center mb-6">
              أدخل بريدك الإلكتروني وسنرسل لك رابط لإعادة تعيين كلمة المرور.
            </p>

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

              {/* Submit Button */}
              <AuthButton type="submit" loading={loading} fullWidth>
                إرسال رابط إعادة التعيين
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

export default ForgetPassword;
