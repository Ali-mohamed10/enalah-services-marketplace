import React, { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import {
  Close,
  CloudUpload,
  PhotoCamera,
  Warning,
  CheckCircle,
} from "@mui/icons-material";
import { compressImage } from "../../utils/imageCompression";

const EditProfileModal = ({ isOpen, onClose, user, onSave }) => {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm();

  const [previewImage, setPreviewImage] = useState(null);
  const [profileFile, setProfileFile] = useState(null);
  const [imageError, setImageError] = useState(null);
  const [toast, setToast] = useState(null); // { message, type: "error" | "success" }
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (user) {
      setValue("fullName", user.fullName);
      setValue("jobTitle", user.jobTitle);
      setValue("about", user.about);
      setPreviewImage(user.profileImageUrl || user.profileImageBase64);
    }
  }, [user, setValue]);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    setImageError(null);
    setToast(null);

    if (!file) return;

    const MAX_SIZE = 10 * 1024 * 1024; // 10MB

    // Validation: Check if file is an image
    if (!file.type.startsWith("image/")) {
      setToast({ message: "الرجاء اختيار صورة صالحة", type: "error" });
      return;
    }

    // Validation: Check file size (max 10MB)
    if (file.size > MAX_SIZE) {
      setToast({ message: "حجم الصورة يجب ألا يتجاوز 10 ميجا", type: "error" });
      return;
    }

    try {
      // Compress using browser-image-compression (returns File object)
      const compressedFile = await compressImage(file);
      setProfileFile(compressedFile);
      
      // Set local URL for preview
      const previewUrl = URL.createObjectURL(compressedFile);
      setPreviewImage(previewUrl);
    } catch (error) {
      console.error("Compression Error:", error);
      setImageError("فشل ضغط الصورة، يرجى المحاولة مرة أخرى");
      setToast({ message: "حدث خطأ أثناء معالجة الصورة", type: "error" });
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const onSubmit = async (data) => {
    let profileImageUrl = user.profileImageUrl || "";

    if (profileFile) {
      try {
        const { uploadFile } = await import("../../services/storageService");
        const path = `profile-images/${user.id || user.uid}/avatar.webp`;
        profileImageUrl = await uploadFile(profileFile, path);
      } catch (error) {
        console.error("Error uploading profile image:", error);
        setToast({ message: "حدث خطأ أثناء رفع صورة الملف الشخصي", type: "error" });
        return;
      }
    }

    const updatedData = {
      ...data,
      profileImageUrl,
      profileImageBase64: "", // Clear legacy Base64 representation to save space
    };
    await onSave(updatedData);
    onClose();
  };

  return (
    <>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div
              className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-slideUp"
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-800">
                  تعديل الملف الشخصي
                </h2>
                <button
                  onClick={onClose}
                  className="text-gray-500 hover:text-red-500 transition-colors"
                >
                  <Close />
                </button>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
                {/* Image Upload Section */}
                <div className="flex flex-col items-center justify-center mb-6">
                  <div
                    className="relative w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-md cursor-pointer group"
                    onClick={triggerFileInput}
                  >
                    {previewImage ? (
                      <img
                        src={previewImage}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400">
                        <CloudUpload fontSize="large" />
                      </div>
                    )}

                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <PhotoCamera className="text-white" />
                    </div>
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileSelect}
                  />

                  <button
                    type="button"
                    onClick={triggerFileInput}
                    className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    تغيير الصورة
                  </button>

                  {imageError && (
                    <p className="text-red-500 text-xs mt-2">{imageError}</p>
                  )}
                </div>

                {/* Full Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    الاسم الكامل
                  </label>
                  <input
                    type="text"
                    {...register("fullName", { required: "الاسم مطلوب" })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  />
                  {errors.fullName && (
                    <span className="text-red-500 text-xs">
                      {errors.fullName.message}
                    </span>
                  )}
                </div>

                {/* Job Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    المسمى الوظيفي
                  </label>
                  <input
                    type="text"
                    {...register("jobTitle")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  />
                </div>

                {/* About */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    نبذة عني
                  </label>
                  <textarea
                    {...register("about")}
                    rows="4"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
                  ></textarea>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 px-4 py-2 bg-main text-white rounded-lg hover:bg-main-muted transition-colors disabled:opacity-70 disabled:cursor-not-allowed shadow-md shadow-main/20 hover:shadow-lg"
                  >
                    {isSubmitting ? "جاري الحفظ..." : "حفظ التغييرات"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      {/* Toast Notification */}
        {toast && (
          <div
            className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 min-w-[300px] justify-between animate-fadeIn ${
              toast.type === "error"
                ? "bg-red-500 text-white"
                : "bg-green-500 text-white"
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === "error" ? (
                <Warning className="text-white" />
              ) : (
                <CheckCircle className="text-white" />
              )}
              <span className="font-bold text-sm">{toast.message}</span>
            </div>
            <button
              onClick={() => setToast(null)}
              className="text-white/80 hover:text-white transition-colors"
            >
              <Close fontSize="small" />
            </button>
          </div>
        )}
    </>
  );
};

export default EditProfileModal;
