import React, { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import PersonIcon from "@mui/icons-material/Person";
import WorkIcon from "@mui/icons-material/Work";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import ImageIcon from "@mui/icons-material/Image";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import AuthInput from "./AuthInput";
import AuthButton from "./AuthButton";
import PhoneInputField from "./PhoneInputField";
import FormError from "./FormError";
import { checkUsernameExists } from "../../services/authService";
import { compressImage } from "../../utils/imageCompression";

const saudiProvinces = [
  "الرياض",
  "مكة المكرمة",
  "المدينة المنورة",
  "القصيم",
  "المنطقة الشرقية",
  "عسير",
  "تبوك",
  "حائل",
  "الحدود الشمالية",
  "جازان",
  "نجران",
  "الباحة",
  "الجوف",
];

const SignUpForm = ({ 
  onSubmit, 
  submitButtonText = "إنشاء الحساب",
  hideTerms = false,
  hideLoginLink = false,
  externalError = "",
  defaultUserType = "buyer"
}) => {
  const [loading, setLoading] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [error, setError] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [profileImage, setProfileImage] = useState(null);
  const [profileImagePreview, setProfileImagePreview] = useState("");

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    watch,
    setError: setFormError,
  } = useForm({
    defaultValues: {
      userType: defaultUserType,
    },
  });

  const username = watch("username");

  // Check username availability in real-time (debounced)
  React.useEffect(() => {
    // Reset error if username is too short
    if (!username || username.length < 3) {
      setUsernameError("");
      setCheckingUsername(false);
      return;
    }

    // Validate username format first
    const usernameRegex = /^[A-Za-z0-9_]+$/;
    if (!usernameRegex.test(username)) {
      setUsernameError("");
      setCheckingUsername(false);
      return; // Format validation is handled by react-hook-form
    }

    // Debounce the check
    const timeoutId = setTimeout(async () => {
      try {
        setCheckingUsername(true);
        const exists = await checkUsernameExists(username);
        if (exists) {
          setUsernameError(
            "اسم المستخدم الذي اخترته مستخدم من قبل، يرجى اختيار اسم آخر.",
          );
          setFormError("username", {
            type: "manual",
            message:
              "اسم المستخدم الذي اخترته مستخدم من قبل، يرجى اختيار اسم آخر.",
          });
        } else {
          setUsernameError("");
          setFormError("username", null);
        }
      } catch (err) {
        console.error("Error checking username:", err);
      } finally {
        setCheckingUsername(false);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [username, setFormError]);

  // Handle profile image selection and compression
  const handleImageChange = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("الرجاء اختيار ملف صورة صحيح");
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError("حجم الصورة كبير جداً، الحد الأقصى 10 ميجابايت");
      return;
    }

    try {
      setLoading(true);
      setError("");

      // Compress using our helper (returns File object)
      const compressedFile = await compressImage(file);
      
      // Create local URL for preview
      const previewUrl = URL.createObjectURL(compressedFile);
      setProfileImagePreview(previewUrl);
      setProfileImage(compressedFile);
      
      setLoading(false);
    } catch (err) {
      setError(err.message || "حدث خطأ أثناء معالجة الصورة");
      setLoading(false);
    }
  }, []);

  const handleFormSubmit = async (data) => {
    try {
      setLoading(true);
      setError("");

      // Validate username format (English letters, numbers, underscore)
      const usernameRegex = /^[A-Za-z0-9_]+$/;
      if (!usernameRegex.test(data.username)) {
        setError(
          "اسم المستخدم يجب أن يحتوي على أحرف إنجليزية وأرقام وشرطة سفلية فقط",
        );
        setLoading(false);
        return;
      }

      // Final check: ensure username is not taken (double-check before submission)
      if (usernameError) {
        setError(usernameError);
        setLoading(false);
        return;
      }

      // Validate user type
      if (
        !data.userType ||
        (data.userType !== "seller" && data.userType !== "buyer")
      ) {
        setError("الرجاء اختيار نوع المستخدم");
        setLoading(false);
        return;
      }

      // Call the external onSubmit handler
      await onSubmit(data, profileImage);

    } catch (err) {
      // Allow the caller to pass specific error messages via catch block
      setError(typeof err === "string" ? err : (err.message || "حدث خطأ غير متوقع"));
    } finally {
      setLoading(false);
    }
  };

  const displayError = error || externalError;

  return (
    <>
      {displayError && <FormError message={displayError} />}

      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        {/* Full Name */}
        <AuthInput
          id="fullName"
          label="الاسم الكامل"
          type="text"
          icon={<PersonIcon className="w-5 h-5" />}
          error={errors.fullName?.message}
          register={register("fullName", {
            required: "الاسم الكامل مطلوب",
            minLength: {
              value: 2,
              message: "الاسم يجب أن يكون على الأقل حرفين",
            },
          })}
          autoComplete="name"
        />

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

        {/* Username */}
        <div className="mb-4">
          <label
            htmlFor="username"
            className="block mb-1 text-sm font-medium text-foreground text-right"
          >
            اسم المستخدم
          </label>
          <div className="relative flex items-center">
            <input
              id="username"
              type="text"
              dir="ltr"
              className={`w-full rounded-lg border px-10 py-2 text-sm bg-surface text-foreground placeholder:text-foreground-soft focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary ${
                errors.username || usernameError
                  ? ""
                  : "border-border-subtle"
              }`}
              autoComplete="username"
              {...register("username", {
                required: "اسم المستخدم مطلوب",
                minLength: {
                  value: 3,
                  message: "اسم المستخدم يجب أن يكون على الأقل 3 أحرف",
                },
                pattern: {
                  value: /^[A-Za-z0-9_]+$/,
                  message:
                    "اسم المستخدم يجب أن يحتوي على أحرف إنجليزية وأرقام وشرطة سفلية فقط",
                },
              })}
            />
            <span className="absolute right-3 text-gray-500 flex items-center pointer-events-none">
              <AccountCircleIcon className="w-5 h-5" />
            </span>
            {checkingUsername && (
              <span className="absolute left-3 text-gray-500">
                <span className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin inline-block" />
              </span>
            )}
          </div>
          <p className="mt-1 text-[12px] text-foreground-soft text-right">
            * اسم المستخدم يجب أن يحتوي على أحرف إنجليزية وأرقام وشرطة سفلية
            (_) فقط، ولا يقل عن 3 أحرف.
          </p>
          {(errors.username?.message || usernameError) && (
            <p className="mt-1 text-xs text-danger text-right">
              {usernameError || errors.username?.message}
            </p>
          )}
          {!errors.username &&
            !usernameError &&
            username &&
            username.length >= 3 &&
            /^[A-Za-z0-9_]+$/.test(username) &&
            !checkingUsername && (
              <p className="mt-1 text-xs text-success text-right">
                ✓ اسم المستخدم متاح
              </p>
            )}
        </div>

        {/* Password */}
        <AuthInput
          id="password"
          label="كلمة المرور"
          type="password"
          icon={<LockIcon className="w-5 h-5" />}
          error={errors.password?.message}
          register={register("password", {
            required: "كلمة المرور مطلوبة",
            minLength: {
              value: 6,
              message: "كلمة المرور يجب أن تكون على الأقل 6 أحرف",
            },
          })}
          autoComplete="new-password"
        />

        {/* Job Title */}
        <AuthInput
          id="jobTitle"
          label="المسمى الوظيفي"
          type="text"
          icon={<WorkIcon className="w-5 h-5" />}
          error={errors.jobTitle?.message}
          register={register("jobTitle", {
            required: "المسمى الوظيفي مطلوب",
          })}
          autoComplete="organization-title"
        />

        {/* Region */}
        <div className="mb-4">
          <label className="block mb-1 text-sm font-medium text-foreground text-right">
            المنطقة
          </label>
          <div className="relative flex items-center">
            <select
              id="region"
              className={`w-full rounded-lg border px-10 py-2 text-sm bg-surface text-foreground appearance-none focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary ${
                errors.region ? "border-danger" : "border-border-subtle"
              }`}
              {...register("region", { required: "المنطقة مطلوبة" })}
            >
              <option value="">اختر المنطقة</option>
              {saudiProvinces.map((province) => (
                <option key={province} value={province}>
                  {province}
                </option>
              ))}
            </select>
            <span className="absolute right-3 text-gray-500 flex items-center pointer-events-none">
              <LocationOnIcon className="w-5 h-5" />
            </span>
            <span className="absolute left-3 text-gray-500 pointer-events-none">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </span>
          </div>
          {errors.region && (
            <p className="mt-1 text-xs text-danger text-right">
              {errors.region.message}
            </p>
          )}
        </div>

        {/* Phone Number with Country Flag & Code */}
        <PhoneInputField
          id="phoneNumber"
          name="phoneNumber"
          label="رقم الهاتف"
          control={control}
          error={errors.phoneNumber?.message}
        />

        {/* User Type */}
        <div className="mb-4">
          <label className="block mb-2 text-sm font-medium text-foreground text-right">
            نوع المستخدم
          </label>
          <div className="flex gap-4" dir="rtl">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                value="seller"
                {...register("userType", {
                  required: "الرجاء اختيار نوع المستخدم",
                })}
                className="w-4 h-4 text-primary focus:ring-primary"
              />
              <span className="text-sm text-foreground">مقدم خدمة</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                value="buyer"
                {...register("userType", {
                  required: "الرجاء اختيار نوع المستخدم",
                })}
                className="w-4 h-4 text-primary focus:ring-primary"
              />
              <span className="text-sm text-foreground">طالب خدمة</span>
            </label>
          </div>
          {errors.userType && (
            <p className="mt-1 text-xs text-danger text-right">
              {errors.userType.message}
            </p>
          )}
        </div>

        {/* Profile Image */}
        <div className="mb-4">
          <label className="block mb-2 text-sm font-medium text-foreground text-right">
            صورة الملف الشخصي
          </label>
          <div className="flex flex-col gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              id="profileImage"
            />
            <label
              htmlFor="profileImage"
              className="flex items-center justify-center gap-2 px-4 py-2 border border-border-subtle rounded-lg cursor-pointer hover:bg-surface-alt transition-colors text-sm text-foreground"
            >
              <ImageIcon className="w-5 h-5" />
              <span>اختر صورة</span>
            </label>
            {profileImagePreview && (
              <div className="mt-2">
                <img
                  src={profileImagePreview}
                  alt="معاينة الصورة"
                  className="w-24 h-24 object-cover rounded-lg border border-border-subtle"
                />
              </div>
            )}
          </div>
        </div>

        {/* Terms and Conditions */}
        {!hideTerms && (
          <div className="mb-6">
            <div className="flex items-start gap-3" dir="rtl">
              <div className="flex items-center h-5 mt-0.5">
                <input
                  id="terms"
                  type="checkbox"
                  className={`w-4 h-4 rounded border bg-surface cursor-pointer ${
                    errors.termsAccepted
                      ? "border-danger focus:ring-danger"
                      : "border-border-subtle focus:ring-primary"
                  } text-primary focus:ring-2 focus:ring-offset-2`}
                  {...register("termsAccepted", {
                    required: "يجب الموافقة على الشروط والأحكام لإنشاء الحساب.",
                  })}
                />
              </div>
              <div className="text-sm">
                <label
                  htmlFor="terms"
                  className="font-medium text-foreground cursor-pointer select-none"
                >
                  أوافق على{" "}
                  <Link
                    to="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline font-bold"
                  >
                    الشروط والأحكام
                  </Link>{" "}
                  و{" "}
                  <Link
                    to="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline font-bold"
                  >
                    سياسة الخصوصية
                  </Link>
                </label>
              </div>
            </div>
            {errors.termsAccepted && (
              <p className="mt-1 text-xs text-danger text-right font-medium">
                {errors.termsAccepted.message}
              </p>
            )}
          </div>
        )}

        {/* Submit Button */}
        <AuthButton type="submit" loading={loading} fullWidth>
          {submitButtonText}
        </AuthButton>
      </form>

      {!hideLoginLink && (
        <div className="mt-6 text-center">
          <p className="text-sm text-foreground-soft">
            لديك حساب بالفعل؟{" "}
            <Link
              to="/auth/signin"
              className="text-primary hover:underline font-medium"
            >
              تسجيل الدخول
            </Link>
          </p>
        </div>
      )}
    </>
  );
};

export default SignUpForm;
