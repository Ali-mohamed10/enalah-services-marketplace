import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { toast } from "react-toastify";
import {
  HiUser,
  HiMail,
  HiPencilAlt,
  HiExclamationCircle,
  HiLightBulb,
} from "react-icons/hi";

const ComplaintsSuggestionsForm = ({ type }) => {
  const isComplaint = type === "complaint";

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "الاسم الكامل مطلوب";
    }

    if (!formData.email.trim()) {
      newErrors.email = "البريد الإلكتروني مطلوب";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "البريد الإلكتروني غير صالح";
    }

    if (!formData.message.trim()) {
      newErrors.message = "التفاصيل مطلوبة";
    } else if (formData.message.trim().length < 10) {
      newErrors.message = "يجب أن تكون 10 أحرف على الأقل";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);

    try {
      const { error } = await supabase.from("customer_notes").insert({
        id: crypto.randomUUID(),
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        message: formData.message.trim(),
        type,
        status: "pending",
        created_at: new Date().toISOString(),
      });
      if (error) throw error;

      toast.success(
        isComplaint
          ? "تم إرسال الشكوى بنجاح، سيتم مراجعتها قريبًا."
          : "تم إرسال الاقتراح بنجاح، شكراً لمساهمتك في تحسين المنصة.",
        { position: "top-center", autoClose: 4000 },
      );

      setFormData({ fullName: "", email: "", message: "" });
      setErrors({});
    } catch (error) {
      console.error("Error submitting note:", error);
      toast.error("حدث خطأ أثناء الإرسال. يرجى المحاولة مرة أخرى.", {
        position: "top-center",
        autoClose: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 hover:shadow-2xl transition-shadow duration-300">
      <div className="flex items-center gap-3 mb-6">
        <div
          className={`p-3 rounded-lg ${isComplaint ? "bg-main/10 text-main" : "bg-yellow-100 text-yellow-600"}`}
        >
          {isComplaint ? (
            <HiExclamationCircle className="w-6 h-6" />
          ) : (
            <HiLightBulb className="w-6 h-6" />
          )}
        </div>
        <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
          {isComplaint ? "تقديم شكوى" : "تقديم اقتراح لتحسين المنصة"}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            الاسم الكامل <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <HiUser className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="أدخل اسمك الكامل"
              className={`w-full pr-10 pl-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200 ${
                errors.fullName
                  ? "border-red-500 focus:ring-red-500"
                  : "border-gray-300"
              }`}
            />
          </div>
          {errors.fullName && (
            <p className="mt-1 text-sm text-red-500">{errors.fullName}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            البريد الإلكتروني <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <HiMail className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="example@domain.com"
              className={`w-full pr-10 pl-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200 ${
                errors.email
                  ? "border-red-500 focus:ring-red-500"
                  : "border-gray-300"
              }`}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-sm text-red-500">{errors.email}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {isComplaint ? "تفاصيل الشكوى" : "تفاصيل الاقتراح"}{" "}
            <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute top-3 right-3 pointer-events-none">
              <HiPencilAlt className="h-5 w-5 text-gray-400" />
            </div>
            <textarea
              name="message"
              value={formData.message}
              onChange={handleChange}
              placeholder={
                isComplaint
                  ? "اكتب تفاصيل الشكوى بوضوح..."
                  : "اكتب اقتراحك لتحسين المنصة..."
              }
              rows="5"
              className={`w-full pr-10 pl-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200 resize-none ${
                errors.message
                  ? "border-red-500 focus:ring-red-500"
                  : "border-gray-300"
              }`}
            />
          </div>
          {errors.message && (
            <p className="mt-1 text-sm text-red-500">{errors.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3 px-6 rounded-lg text-white font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : isComplaint
                ? "bg-main shadow-md shadow-main/80"
                : "bg-yellow-500 shadow-md shadow-yellow-200"
          }`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2">
              <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
              <span>جاري الإرسال...</span>
            </div>
          ) : isComplaint ? (
            "إرسال الشكوى"
          ) : (
            "إرسال الاقتراح"
          )}
        </button>
      </form>
    </div>
  );
};

export default ComplaintsSuggestionsForm;
