import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { deliveryTimes, categories } from "../../data/serviceData";
import {
  compressImage,
  compressServiceCover,
  compressServiceGallery,
  validateImageFile,
} from "../../utils/imageCompression";
import {
  CloudUpload,
  Delete,
  AddCircle,
  Image as ImageIcon,
  CheckCircle,
  Warning,
  Save,
  DeleteSweep,
  Close,
  Assignment,
  Info,
} from "@mui/icons-material";
import { checkForbiddenContactInfo } from "../../utils/contentFilter";
import { getFirestoreErrorMessageAr } from "../../utils/firebaseErrors";

// --- Constants ---
const DRAFT_KEY_PREFIX = "serviceDraft_";
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_GALLERY_IMAGES = 10;

const initialFormState = {
  title: "",
  description: "",
  price: "5",
  deliveryTime: "يوم واحد",
  category: "",
  categories: [],
  mainCategory: "",
  features: [""],
  receive: [""],
  coverImageBase64: null,
  galleryImagesBase64: [],
  verificationDocumentBase64: null,
};

const ServiceForm = ({ mode = "create", initialData = null, onSubmit, adminMode = false, adminUserId: _adminUserId = null }) => {
  const { userData } = useAuth();
  const isBuyer = adminMode ? false : userData?.userType === "buyer";

  // --- State ---
  const [formData, setFormData] = useState(initialFormState);
  const [coverImageFile, setCoverImageFile] = useState(null);
  const [galleryImageFiles, setGalleryImageFiles] = useState([]); // Array of { preview, file }
  const [verificationDocumentFile, setVerificationDocumentFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saveStatus, setSaveStatus] = useState(""); // "saved", "saving", "error"
  const [toast, setToast] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [priceError, setPriceError] = useState("");
  const [replacingIndex, setReplacingIndex] = useState(null);

  const SARIcon = ({ className }) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1124.14 1256.39"
      className={className}
    >
      <path
        d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"
        fill="currentColor"
      />
      <path
        d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"
        fill="currentColor"
      />
    </svg>
  );

  // --- Refs ---
  const coverInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const docInputRef = useRef(null);
  const autoSaveTimerRef = useRef(null);

  // Draft Key based on mode and potentially ID (if we passed ID, but for now generic for create)
  // For edit mode, we might want a unique key per service ID, but initialData handles the main load.
  // Let's use a generic key for create, and maybe skip autosave for edit OR use a specific key if provided?
  // The requirement says "Save all input fields to localStorage using useEffect so data persists on refresh".
  // For edit mode, we should probably use the service ID in the key if possible, but we don't have it as a prop.
  // However, `initialData` usually comes with an ID.
  const draftKey =
    mode === "create"
      ? `${DRAFT_KEY_PREFIX}create`
      : `${DRAFT_KEY_PREFIX}edit_${initialData?.id || "unknown"}`;

  // --- 1. Initialization ---
  useEffect(() => {
    if (mode === "edit" && initialData) {
      setFormData({
        title: initialData.title || "",
        description: initialData.description || "",
        price:
          initialData.price !== undefined &&
          initialData.price !== null &&
          Number(initialData.price) === 0 &&
          initialData.price !== "تطوع"
            ? "التواصل اولا"
            : initialData.price?.toString() || "5",
        deliveryTime: initialData.deliveryTime || "يوم واحد",
        category: initialData.category || "",
        categories:
          initialData.categories ||
          (initialData.category ? [initialData.category] : []),
        mainCategory: initialData.mainCategory || "",
        features: initialData.features?.length ? initialData.features : [""],
        receive: initialData.receive?.length ? initialData.receive : [""],
        coverImageBase64: initialData.coverImageBase64 || null,
        galleryImagesBase64: initialData.galleryImagesBase64 || [],
        verificationDocumentBase64:
          initialData.verificationDocumentBase64 || null,
      });
      setIsLoaded(true);
    } else if (mode === "create") {
      // Load from local storage
      try {
        const savedDraft = localStorage.getItem(draftKey);
        if (savedDraft) {
          setFormData((prev) => ({ ...prev, ...JSON.parse(savedDraft) }));
        }
      } catch (err) {
        console.error("Failed to load draft:", err);
      } finally {
        setIsLoaded(true);
      }
    }
  }, [mode, initialData, draftKey]);

  // --- 2. Auto-Save ---
  useEffect(() => {
    if (!isLoaded) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    setSaveStatus("saving");

    autoSaveTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify(formData));
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus(""), 2000);
      } catch (err) {
        console.error("Auto-save failed:", err);
        setSaveStatus("error");
      }
    }, 1000);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [formData, isLoaded, draftKey]);

  // --- Handlers ---

  const handleClearDraft = () => {
    if (
      window.confirm(
        "هل أنت متأكد من حذف المسودة؟ سيتم فقدان جميع البيانات المدخلة.",
      )
    ) {
      localStorage.removeItem(draftKey);
      if (mode === "create") {
        setFormData(initialFormState);
      } else if (mode === "edit" && initialData) {
        // Reset to initial data
        setFormData({
          title: initialData.title || "",
          description: initialData.description || "",
          price:
          initialData.price !== undefined &&
          initialData.price !== null &&
          Number(initialData.price) === 0 &&
          initialData.price !== "تطوع"
            ? "التواصل اولا"
            : initialData.price?.toString() || "5",
          deliveryTime: initialData.deliveryTime || "يوم واحد",
          category: initialData.category || "",
          categories:
            initialData.categories ||
            (initialData.category ? [initialData.category] : []),
          mainCategory: initialData.mainCategory || "",
          features: initialData.features?.length ? initialData.features : [""],
          receive: initialData.receive?.length ? initialData.receive : [""],
          coverImageBase64: initialData.coverImageBase64 || null,
          galleryImagesBase64: initialData.galleryImagesBase64 || [],
          verificationDocumentBase64:
            initialData.verificationDocumentBase64 || null,
        });
      }
      setSaveStatus("");
    }
  };

  const handlePriceChange = (e) => {
    const value = e.target.value;

    // Validation: English digits only
    if (value && /[^0-9.]/.test(value)) {
      setPriceError("الرجاء إدخال المبلغ بالأرقام الإنجليزية فقط (0-9)");
    } else {
      setPriceError("");
    }

    setFormData((prev) => ({ ...prev, price: value }));
  };

  const handlePriceBlur = () => {
    if (priceError || !formData.price) return;
    if (formData.price === "تطوع" || formData.price === "التواصل اولا") return;

    const num = parseFloat(formData.price);
    if (!isNaN(num)) {
      if (num <= 0) {
        setFormData((prev) => ({ ...prev, price: "التواصل اولا" }));
      } else {
        setFormData((prev) => ({ ...prev, price: num.toFixed(2) }));
      }
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    // If category is being changed, also set mainCategory
    if (name === "category" && value) {
      // Find the main category that contains this option
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        mainCategory: value,
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleListChange = (index, value, field) => {
    const newList = [...formData[field]];
    newList[index] = value;
    setFormData((prev) => ({ ...prev, [field]: newList }));
  };

  const addListItem = (field) => {
    setFormData((prev) => ({ ...prev, [field]: [...prev[field], ""] }));
  };

  const removeListItem = (index, field) => {
    const newList = formData[field].filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, [field]: newList }));
  };

  const handleCategoryChange = (e) => {
    const { value, checked } = e.target;

    if (checked) {
      // Add category if not already present
      setFormData((prev) => ({
        ...prev,
        categories: [...prev.categories, value],
        // Set mainCategory to the first selected category
        mainCategory: prev.categories.length === 0 ? value : prev.mainCategory,
      }));
    } else {
      // Remove category
      const newCategories = formData.categories.filter((cat) => cat !== value);
      setFormData((prev) => ({
        ...prev,
        categories: newCategories,
        // Update mainCategory if it was removed
        mainCategory:
          prev.mainCategory === value && newCategories.length > 0
            ? newCategories[0]
            : prev.mainCategory,
      }));
    }
  };

  const removeCategory = (categoryToRemove) => {
    const newCategories = formData.categories.filter(
      (cat) => cat !== categoryToRemove,
    );
    setFormData((prev) => ({
      ...prev,
      categories: newCategories,
      // Update mainCategory if it was removed
      mainCategory:
        prev.mainCategory === categoryToRemove && newCategories.length > 0
          ? newCategories[0]
          : prev.mainCategory,
    }));
  };

  const handleImageUpload = async (e, type) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setToast(null);

    // Validation
    for (const file of files) {
      const val = validateImageFile(file, MAX_IMAGE_SIZE);
      if (!val.valid) {
        setToast({ message: val.error, type: "error" });
        return;
      }
    }

    if (type === "gallery") {
      if (
        formData.galleryImagesBase64.length + files.length >
        MAX_GALLERY_IMAGES
      ) {
        setToast({ message: "الحد الأقصى لعدد الصور هو 10", type: "error" });
        return;
      }
    }

    // Processing
    try {
      setSaveStatus("saving");

      const processedFiles = [];
      const processedPreviews = [];
      for (const file of files) {
        let compressedFile;
        if (type === "cover") {
          compressedFile = await compressServiceCover(file);
        } else if (type === "gallery") {
          compressedFile = await compressServiceGallery(file);
        } else {
          compressedFile = await compressImage(file, 0.4, 1200, 0.82);
        }
        processedFiles.push(compressedFile);
        processedPreviews.push(URL.createObjectURL(compressedFile));
      }

      if (type === "cover") {
        setCoverImageFile(processedFiles[0]);
        setFormData((prev) => ({
          ...prev,
          coverImageBase64: processedPreviews[0],
        }));
      } else if (type === "verification") {
        setVerificationDocumentFile(processedFiles[0]);
        setFormData((prev) => ({
          ...prev,
          verificationDocumentBase64: processedPreviews[0],
        }));
      } else if (replacingIndex !== null) {
        const oldPreview = formData.galleryImagesBase64[replacingIndex];
        
        // Remove old file reference if any
        setGalleryImageFiles((prev) => {
          const filtered = prev.filter((item) => item.preview !== oldPreview);
          return [...filtered, { preview: processedPreviews[0], file: processedFiles[0] }];
        });

        setFormData((prev) => {
          const newGallery = [...prev.galleryImagesBase64];
          newGallery[replacingIndex] = processedPreviews[0];
          return { ...prev, galleryImagesBase64: newGallery };
        });
        setReplacingIndex(null);
      } else {
        // Add new files to state
        const newFiles = processedPreviews.map((preview, i) => ({
          preview,
          file: processedFiles[i],
        }));
        setGalleryImageFiles((prev) => [...prev, ...newFiles]);

        setFormData((prev) => ({
          ...prev,
          galleryImagesBase64: [
            ...prev.galleryImagesBase64,
            ...processedPreviews,
          ],
        }));
      }
      setSaveStatus("saved");
    } catch (err) {
      console.error("Error processing images:", err);
      const errorMessage =
        err.message?.includes("not supported") || err.message?.includes("valid")
          ? "تنسيق الصورة غير مدعوم أو تالف"
          : "حدث خطأ أثناء معالجة الصور";

      setToast({ message: errorMessage, type: "error" });
      setSaveStatus("error");
    } finally {
      e.target.value = "";
    }
  };

  const removeGalleryImage = (index) => {
    const newGallery = [...formData.galleryImagesBase64];
    const removedPreview = newGallery.splice(index, 1)[0];
    setFormData((prev) => ({ ...prev, galleryImagesBase64: newGallery }));
    
    // Remove from files array too
    setGalleryImageFiles((prev) => prev.filter((item) => item.preview !== removedPreview));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validation
    const cleanTitle = formData.title ? formData.title.trim() : "";
    if (cleanTitle.length < 25 || cleanTitle.length > 70) {
      setError(
        "عنوان الخدمة يجب أن يكون بين 25 و 70 حرفاً لضمان تصدره في محركات البحث ووضوح المخرج للمشتري.",
      );
      setLoading(false);
      return;
    }

    const cleanDesc = formData.description ? formData.description.trim() : "";
    if (cleanDesc.length < 120) {
      setError(
        "وصف الخدمة يجب ألا يقل عن 120 حرفاً لتفادي المحتوى الضعيف في محركات البحث (اشرح تفاصيل المخرجات، الشروط، وصيغ الملفات).",
      );
      setLoading(false);
      return;
    }

    if (cleanDesc.length > 2500) {
      setError("وصف الخدمة تجاوز الحد الأقصى المسموح به (2500 حرف).");
      setLoading(false);
      return;
    }

    // Off-platform contact validation
    const titleCheck = checkForbiddenContactInfo(formData.title);
    if (titleCheck.isForbidden) {
      setError("عنوان الخدمة يحتوي على معلومات تواصل خارجية حظرها النظام.");
      setLoading(false);
      return;
    }
    const descCheck = checkForbiddenContactInfo(formData.description);
    if (descCheck.isForbidden) {
      setError(descCheck.reason);
      setLoading(false);
      return;
    }
    if (!formData.categories || formData.categories.length === 0) {
      setError("الرجاء اختيار تصنيف واحد على الأقل للخدمة");
      setLoading(false);
      return;
    }
    if (!formData.coverImageBase64) {
      setError("الرجاء إضافة صورة غلاف للخدمة");
      setLoading(false);
      return;
    }
    if (isBuyer && !formData.verificationDocumentBase64) {
      setError("الرجاء إرفاق وثيقة العمل الحر أو السجل التجاري");
      setLoading(false);
      return;
    }
    const validReceives = formData.receive.filter(
      (item) => item && item.trim().length >= 4,
    );
    if (!validReceives.length) {
      setError(
        "الرجاء إضافة مخرج واحد على الأقل يستلمه المشتري بوضوح (في حقل 'ما الذي سيحصل عليه المشتري')",
      );
      setLoading(false);
      return;
    }
    if (formData.receive.some((item) => !item.trim())) {
      setError("الرجاء تعبئة جميع حقول 'ما الذي سيحصل عليه المشتري' أو حذف الحقول الفارغة");
      setLoading(false);
      return;
    }

    try {
      // Prepare data
      let finalPrice = formData.price;
      let priceNum = 0;

      if (finalPrice !== "تطوع" && finalPrice !== "التواصل اولا") {
        priceNum = parseFloat(finalPrice);
        if (isNaN(priceNum) || priceNum < 0) {
          setError("الرجاء إدخال سعر صحيح للخدمة");
          setLoading(false);
          return;
        }
        if (priceNum === 0) {
          finalPrice = "التواصل اولا";
        } else {
          finalPrice = priceNum.toFixed(2);
        }
      }

      // Generate or reuse ID client-side
      const serviceId = initialData?.id || crypto.randomUUID();
      
      // Load storage upload utilities
      const { uploadFile, uploadBase64 } = await import("../../services/storageService");

      // 1. Upload Cover Image
      let coverImageUrl = formData.coverImageBase64 || "";
      if (coverImageFile) {
        setSaveStatus("saving");
        coverImageUrl = await uploadFile(coverImageFile, `services/${serviceId}/cover.webp`);
      } else if (coverImageUrl && coverImageUrl.startsWith("data:")) {
        setSaveStatus("saving");
        coverImageUrl = await uploadBase64(coverImageUrl, `services/${serviceId}/cover.webp`);
      }

      // 2. Upload Verification Document (if any)
      let verificationDocumentUrl = formData.verificationDocumentBase64 || "";
      if (verificationDocumentFile) {
        setSaveStatus("saving");
        verificationDocumentUrl = await uploadFile(verificationDocumentFile, `services/${serviceId}/verification.webp`);
      } else if (verificationDocumentUrl && verificationDocumentUrl.startsWith("data:")) {
        setSaveStatus("saving");
        verificationDocumentUrl = await uploadBase64(verificationDocumentUrl, `services/${serviceId}/verification.webp`);
      }

      // 3. Upload Gallery Images
      const finalGalleryUrls = [];
      for (let i = 0; i < formData.galleryImagesBase64.length; i++) {
        const item = formData.galleryImagesBase64[i];
        if (item.startsWith("http")) {
          finalGalleryUrls.push(item);
        } else {
          const fileObj = galleryImageFiles.find(f => f.preview === item);
          if (fileObj && fileObj.file) {
            setSaveStatus("saving");
            const uploadedUrl = await uploadFile(
              fileObj.file,
              `services/${serviceId}/gallery/img_${i}_${Date.now()}.webp`
            );
            finalGalleryUrls.push(uploadedUrl);
          } else if (item.startsWith("data:")) {
            setSaveStatus("saving");
            const uploadedUrl = await uploadBase64(
              item,
              `services/${serviceId}/gallery/img_${i}_${Date.now()}.webp`
            );
            finalGalleryUrls.push(uploadedUrl);
          }
        }
      }

      const serviceData = {
        ...formData,
        id: serviceId, // Pre-assign the ID so CreateService doesn't have to generate it
        price: finalPrice,
        priceNumber: priceNum,
        features: formData.features.filter((f) => f.trim() !== ""),
        receive: formData.receive.filter((r) => r.trim() !== ""),
        coverImageUrl: coverImageUrl,
        coverImageBase64: coverImageUrl, // Backward compatibility fallback
        galleryImageUrls: finalGalleryUrls,
        galleryImagesBase64: finalGalleryUrls, // Backward compatibility fallback
        verificationDocumentUrl: verificationDocumentUrl,
        verificationDocumentBase64: verificationDocumentUrl, // Backward compatibility fallback
      };

      // Remove internal state fields if any
      delete serviceData.coverImageFile;
      delete serviceData.galleryImageFiles;
      delete serviceData.verificationDocumentFile;

      await onSubmit(serviceData);

      // Clear draft on success
      localStorage.removeItem(draftKey);
    } catch (err) {
      console.error("Submit error:", err);
      setError(getFirestoreErrorMessageAr(err));
    } finally {
      setLoading(false);
      setSaveStatus("");
    }
  };

  return (
    <div className="max-w-4xl mx-auto font-sans" dir="rtl">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {mode === "create" ? "إضافة خدمة جديدة" : "تعديل الخدمة"}
          </h1>
          <p className="text-gray-600">
            {mode === "create"
              ? "أضف تفاصيل خدمتك بدقة لتجذب المشترين"
              : "قم بتحديث تفاصيل خدمتك"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-sm font-medium transition-colors">
            {saveStatus === "saving" && (
              <span className="text-blue-500">جاري الحفظ...</span>
            )}
            {saveStatus === "saved" && (
              <span className="text-green-600 flex items-center gap-1">
                <CheckCircle fontSize="inherit" /> تم الحفظ
              </span>
            )}
            {saveStatus === "error" && (
              <span className="text-red-500">فشل الحفظ التلقائي</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleClearDraft}
            className="flex items-center gap-2 px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors text-sm font-medium"
          >
            <DeleteSweep fontSize="small" />
            {mode === "create" ? "حذف المسودة" : "إعادة تعيين"}
          </button>
        </div>
      </div>

      {isBuyer && (
        <div className="mb-8 p-4 bg-amber-50 border-r-4 border-amber-500 rounded-lg">
          <h3 className="text-amber-800 font-bold mb-1 flex items-center gap-2">
            <Warning fontSize="small" />
            تنبيه للمشترين
          </h3>
          <p className="text-amber-700 text-sm">
            بما أن نوع حسابك "مشتري"، يجب عليك إرفاق وثيقة العمل الحر أو السجل
            التجاري لتوثيق الخدمة قبل نشرها. ستخضع الخدمة لمراجعة الإدارة خلال ساعة.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Cover Image */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <ImageIcon className="text-blue-600" />
            صورة الغلاف
          </h2>
          <div
            onClick={() => coverInputRef.current.click()}
            className="relative w-full h-64 bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all group overflow-hidden"
          >
            {formData.coverImageBase64 ? (
              <img
                src={formData.coverImageBase64}
                alt="Cover"
                className="w-full h-full object-contain"
              />
            ) : (
              <>
                <CloudUpload className="text-gray-400 text-5xl mb-2 group-hover:text-blue-500 transition-colors" />
                <p className="text-gray-500 font-medium">
                  اضغط لرفع صورة الغلاف
                </p>
                <p className="text-gray-400 text-sm mt-1">
                  الحد الأقصى 10 ميجابايت
                </p>
              </>
            )}
            {formData.coverImageBase64 && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-white font-medium flex items-center gap-2">
                  <CloudUpload /> تغيير الصورة
                </p>
              </div>
            )}
          </div>
          <input
            type="file"
            ref={coverInputRef}
            onChange={(e) => handleImageUpload(e, "cover")}
            accept="image/*"
            className="hidden"
          />
        </section>

        {/* Verification Document (For Buyers Only) */}
        {isBuyer && (
          <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Assignment className="text-amber-600" />
              وثيقة العمل الحر أو السجل التجاري
              <span className="text-red-500 text-sm">*</span>
            </h2>
            <div
              onClick={() => docInputRef.current.click()}
              className="relative w-full h-48 bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-amber-500 hover:bg-amber-50 transition-all group overflow-hidden"
            >
              {formData.verificationDocumentBase64 ? (
                <div className="flex flex-col items-center p-4">
                  <CheckCircle className="text-green-500 text-5xl mb-2" />
                  <p className="text-green-700 font-medium">
                    تم رفع الوثيقة بنجاح
                  </p>
                  <p className="text-gray-500 text-xs mt-1">اضغط للتغيير</p>
                </div>
              ) : (
                <>
                  <CloudUpload className="text-gray-400 text-5xl mb-2 group-hover:text-amber-500 transition-colors" />
                  <p className="text-gray-500 font-medium">
                    اضغط لرفع الوثيقة (صورة)
                  </p>
                  <p className="text-gray-400 text-sm mt-1">
                    الحد الأقصى 10 ميجابايت
                  </p>
                </>
              )}
            </div>
            <input
              type="file"
              ref={docInputRef}
              onChange={(e) => handleImageUpload(e, "verification")}
              accept="image/*"
              className="hidden"
            />
          </section>
        )}

        {/* Basic Info */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">
            تفاصيل الخدمة
          </h2>

          {/* SEO & Quality Guidelines Banner */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-xl p-4 text-xs sm:text-sm text-gray-700">
            <div className="flex items-center gap-2 mb-2 font-bold text-blue-900">
              <Info className="text-blue-600 w-5 h-5" fontSize="small" />
              <span>إرشادات الجودة وتصدر محركات البحث (SEO & AI)</span>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-gray-600 mt-2">
              <li className="flex items-start gap-2 bg-white/80 p-2.5 rounded-lg border border-blue-100">
                <span className="text-blue-600 font-bold">1.</span>
                <span><strong>العنوان (25–70 حرفاً):</strong> حدد الخدمة بدقة وقيمتها المضافة دون اختصار شديد لتظهر كاملة في بحث جوجل.</span>
              </li>
              <li className="flex items-start gap-2 bg-white/80 p-2.5 rounded-lg border border-blue-100">
                <span className="text-blue-600 font-bold">2.</span>
                <span><strong>الوصف (120–2500 حرف):</strong> اشرح الخطوات، الصيغ والشروط لتصدر نتائج الذكاء الاصطناعي وجوجل بدون محتوى ركيك.</span>
              </li>
              <li className="flex items-start gap-2 bg-white/80 p-2.5 rounded-lg border border-blue-100">
                <span className="text-blue-600 font-bold">3.</span>
                <span><strong>المخرجات:</strong> حدد بدقة ما سيتسلمه المشتري بوضوح لحفظ حقوقك وتجنب النزاعات.</span>
              </li>
            </ul>
          </div>

          <div>
            <div className="flex flex-wrap justify-between items-center gap-2 mb-1">
              <label className="block text-sm font-medium text-gray-700">
                عنوان الخدمة <span className="text-red-500">*</span>
              </label>
              <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                formData.title.trim().length >= 25 && formData.title.trim().length <= 70
                  ? "text-emerald-600"
                  : formData.title.trim().length > 70
                  ? "text-red-500"
                  : "text-amber-600"
              }`}>
                {formData.title.trim().length >= 25 && formData.title.trim().length <= 70 ? (
                  "طول ممتاز لمحركات البحث ✓"
                ) : formData.title.trim().length < 25 ? (
                  `متبقي ${25 - formData.title.trim().length} حرف للحد الأدنى (25)`
                ) : (
                  "تجاوزت الحد الأقصى (70)"
                )}
              </span>
            </div>
            <input
              type="text"
              name="title"
              maxLength={70}
              value={formData.title}
              onChange={handleChange}
              placeholder="مثال: تصميم هوية بصرية متكاملة وشعار احترافي لشركتك"
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 outline-none transition-all ${
                formData.title.trim().length > 0 && (formData.title.trim().length < 25 || formData.title.trim().length > 70)
                  ? "border-amber-300 focus:ring-amber-400"
                  : formData.title.trim().length >= 25
                  ? "border-emerald-300 focus:ring-emerald-400"
                  : "border-gray-300 focus:ring-blue-500"
              }`}
            />
            <div className="flex justify-between items-center mt-1 text-xs text-gray-500">
              <span className="text-gray-400">بين 25 و 70 حرفاً (يظهر كاملاً في نتائج بحث جوجل دون قص)</span>
              <span className={`font-mono ${formData.title.trim().length >= 25 ? "text-emerald-600 font-bold" : "text-gray-500"}`}>
                {formData.title.length}/70
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              التصنيفات
              <span className="text-xs text-gray-400 mr-2">
                (اختر واحدة أو أكثر)
              </span>
            </label>
            <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-3 bg-gray-50">
              {categories.filter(cat => cat.id !== "all-services").map((cat, idx) => (
                <label
                  key={idx}
                  className="flex items-center gap-2 cursor-pointer hover:bg-white p-2 rounded transition-colors"
                >
                  <input
                    type="checkbox"
                    name="categories"
                    value={cat.title}
                    checked={formData.categories.includes(cat.title)}
                    onChange={handleCategoryChange}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">{cat.title}</span>
                </label>
              ))}
            </div>
            {formData.categories.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {formData.categories.map((cat, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full"
                  >
                    {cat}
                    <button
                      type="button"
                      onClick={() => removeCategory(cat)}
                      className="hover:text-blue-900"
                    >
                      <Close fontSize="small" className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap justify-between items-center gap-2 mb-1">
              <label className="block text-sm font-medium text-gray-700">
                وصف الخدمة <span className="text-red-500">*</span>
              </label>
              <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                formData.description.trim().length >= 120 && formData.description.trim().length <= 2500
                  ? "text-emerald-600"
                  : formData.description.trim().length > 2500
                  ? "text-red-500"
                  : "text-amber-600"
              }`}>
                {formData.description.trim().length >= 120 && formData.description.trim().length <= 2500 ? (
                  "وصف غني متوافق مع معايير الجودة ✓"
                ) : formData.description.trim().length < 120 ? (
                  `متبقي ${120 - formData.description.trim().length} حرف للحد الأدنى (120)`
                ) : (
                  "تجاوزت الحد الأقصى (2500)"
                )}
              </span>
            </div>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="6"
              maxLength={2500}
              placeholder="اشرح خدمتك بالتفصيل (120 حرفاً على الأقل):&#10;• ما هي مراحل وخطوات العمل؟&#10;• ما هي صيغ الملفات التي ستقدمها للمشتري؟&#10;• ما هي الشروط أو المعلومات المطلوبة للبدء؟&#10;الوصف الواضح يزيد من ظهورك في نتائج البحث ويجذب المشترين الجادين..."
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 outline-none resize-none transition-all ${
                formData.description.trim().length > 0 && formData.description.trim().length < 120
                  ? "border-amber-300 focus:ring-amber-400"
                  : formData.description.trim().length >= 120
                  ? "border-emerald-300 focus:ring-emerald-400"
                  : "border-gray-300 focus:ring-blue-500"
              }`}
            ></textarea>
            <div className="flex justify-between items-center mt-1 text-xs text-gray-500">
              <span className="text-gray-400">الحد الأدنى 120 حرفاً لمنع المحتوى الضعيف (Thin Content)</span>
              <span className={`font-mono ${formData.description.trim().length >= 120 ? "text-emerald-600 font-bold" : "text-gray-500"}`}>
                {formData.description.length}/2500
              </span>
            </div>

            {/* AI Assistant Hint */}
            <div className="mt-2.5 flex items-start gap-2 p-2.5 bg-amber-50/80 border border-amber-200/80 rounded-lg text-xs text-amber-900 leading-relaxed">
              <span className="text-base leading-none select-none">💡</span>
              <div>
                <span className="font-bold ml-1">تحتاج مساعدة في الصياغة؟</span>
                <span>
                  يمكنك الاستعانة بأدوات الذكاء الاصطناعي (مثل ChatGPT) للمساعدة في ترتيب أفكار خدمتك، مع التأكد دائماً من مراجعة الوصف وتخصيصه ليعكس مهاراتك ومخرجاتك وشروطك الفعلية بدقة.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Features & Receive */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              مميزات الخدمة
            </h2>
            <div className="space-y-3">
              {formData.features.map((feature, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={feature}
                    onChange={(e) =>
                      handleListChange(index, e.target.value, "features")
                    }
                    placeholder="ميزة إضافية..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => removeListItem(index, "features")}
                      className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                    >
                      <Delete fontSize="small" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addListItem("features")}
                className="text-blue-600 text-sm font-medium hover:underline flex items-center gap-1"
              >
                <AddCircle fontSize="small" /> إضافة ميزة
              </button>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800">
                ما الذي سيحصل عليه المشتري؟ <span className="text-red-500">*</span>
              </h2>
              <span className="inline-flex items-center whitespace-nowrap shrink-0 text-xs text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200/80 font-medium">
                مطلوب عنصر واحد على الأقل
              </span>
            </div>
            <p className="text-xs text-gray-500 mb-4 leading-relaxed">
              حدد المخرجات الدقيقة والقابلة للتسليم (مثال: ملف PDF عالي الجودة، كود المصدر) لحماية حقوق الطرفين.
            </p>
            <div className="space-y-3">
              {formData.receive.map((item, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) =>
                      handleListChange(index, e.target.value, "receive")
                    }
                    placeholder="مثال: ملف PDF عالي الجودة"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => removeListItem(index, "receive")}
                      className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                    >
                      <Delete fontSize="small" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addListItem("receive")}
                className="text-blue-600 text-sm font-medium hover:underline flex items-center gap-1"
              >
                <AddCircle fontSize="small" /> إضافة عنصر
              </button>
            </div>
          </div>
        </section>

        {/* Pricing & Delivery */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              سعر الخدمة (ريال سعودي)
            </label>
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => {
                  setPriceError("");
                  setFormData(prev => ({ ...prev, price: "تطوع" }));
                }}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-colors ${formData.price === "تطوع" ? "bg-main text-white shadow-sm" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
              >
                تطوع
              </button>
              <button
                type="button"
                onClick={() => {
                  setPriceError("");
                  setFormData(prev => ({ ...prev, price: "التواصل اولا" }));
                }}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-colors ${formData.price === "التواصل اولا" ? "bg-main text-white shadow-sm" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
              >
                التواصل أولاً
              </button>
              <button
                type="button"
                onClick={() => {
                  setPriceError("");
                  if (formData.price === "تطوع" || formData.price === "التواصل اولا") {
                    setFormData(prev => ({ ...prev, price: "" }));
                  }
                }}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-colors ${(formData.price !== "تطوع" && formData.price !== "التواصل اولا") ? "bg-main text-white shadow-sm" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
              >
                إدخال السعر
              </button>
            </div>

            {formData.price !== "تطوع" && formData.price !== "التواصل اولا" && (
              <>
                <div className="relative">
                  <input
                    type="text"
                    name="price"
                    value={formData.price}
                    onChange={handlePriceChange}
                    onBlur={handlePriceBlur}
                    placeholder="أدخل سعر الخدمة (مثال: 100)"
                    className={`w-full text-left pl-4 pr-12 py-3 border rounded-lg focus:ring-2 outline-none transition-all ${
                      priceError
                        ? "border-red-300 focus:ring-red-200 focus:border-red-500"
                        : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                    }`}
                    dir="ltr"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                    <SARIcon className="w-6 h-6 fill-current" />
                  </div>
                </div>
                {priceError && (
                  <p className="text-red-500 text-xs mt-1">{priceError}</p>
                )}
              </>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              مدة التسليم
            </label>
            <select
              name="deliveryTime"
              value={formData.deliveryTime}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            >
              {deliveryTimes.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Gallery */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <ImageIcon className="text-purple-600" />
              معرض الأعمال (اختياري)
            </h2>
            <p className="text-sm text-gray-600">
              الحد الأقصى:{" "}
              <span className="font-semibold text-gray-700">10 صور</span> • حجم
              كل صورة:{" "}
              <span className="font-semibold text-gray-700">
                10 ميجابايت كحد أقصى
              </span>
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {formData.galleryImagesBase64.map((img, index) => (
              <div
                key={index}
                className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 group cursor-pointer"
                onClick={() => {
                  setReplacingIndex(index);
                  galleryInputRef.current.click();
                }}
              >
                <img
                  src={img}
                  alt={`Gallery ${index}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="text-white text-[10px] font-medium flex flex-col items-center gap-1">
                    <CloudUpload fontSize="small" />
                    تغيير الصورة
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeGalleryImage(index);
                  }}
                  className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full transition-opacity z-10"
                >
                  <Delete fontSize="small" />
                </button>
              </div>
            ))}

            {formData.galleryImagesBase64.length < MAX_GALLERY_IMAGES && (
              <div
                onClick={() => {
                  setReplacingIndex(null);
                  galleryInputRef.current.click();
                }}
                className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition-all text-gray-400 hover:text-purple-500"
              >
                <AddCircle fontSize="large" />
                <span className="text-xs mt-1">إضافة صورة</span>
              </div>
            )}
          </div>
          <input
            type="file"
            ref={galleryInputRef}
            onChange={(e) => handleImageUpload(e, "gallery")}
            accept="image/*"
            multiple
            className="hidden"
          />
        </section>

        {/* Error Message */}
        {error && (
          <div
            className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center gap-2 animate-fade-in"
          >
            <Warning /> {error}
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="bg-main hover:bg-main-muted text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-main/20 hover:shadow-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading
              ? "جاري الحفظ..."
              : mode === "create"
                ? "نشر الخدمة"
                : "حفظ التعديلات"}
            {!loading && <Save fontSize="small" />}
          </button>
        </div>
      </form>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 min-w-[300px] justify-between animate-fade-down ${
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
    </div>
  );
};

export default ServiceForm;
