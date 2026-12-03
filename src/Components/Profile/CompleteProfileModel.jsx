import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import {
  Close,
  CloudUpload,
  Business,
  Person,
  CheckCircle,
  Description,
  Warning,
} from "@mui/icons-material";
import { supabase } from "../../lib/supabaseClient";
import { toast } from "react-toastify";
import { compressImage } from "../../utils/imageCompression";
import { createAdminNotification } from "../../services/firebaseService";

const CompleteProfileModal = ({ isOpen, onClose, user, onUpdate }) => {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      entityType: "individual", // "individual" | "organization"
      userType: user?.userType || "buyer",
    },
  });

  const [documentFile, setDocumentFile] = useState(null);
  const [documentPreview, setDocumentPreview] = useState(null); // For images
  const [documentName, setDocumentName] = useState(""); // For PDFs
  const [uploadError, setUploadError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef(null);

  // حساب ما إذا كان الطلب قد أُرسل بالفعل مع بيانات كاملة
  const hasSubmittedWithData = (() => {
    if (user?.userType === "buyer") {
      // المشتري لا يحتاج وثيقة، pending تعني مراجعة فعلية
      return user?.verificationStatus === "pending";
    }
    // البائع: يجب وجود وثيقة (بالتنسيق الجديد أو القديم)
    return (
      user?.verificationStatus === "pending" &&
      (user?.verificationData?.hasDocument === true ||
        (user?.verificationData?.documentBase64 != null &&
          user?.verificationData?.documentBase64 !== ""))
    );
  })();

  const entityType = watch("entityType");
  const userType = watch("userType");

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError("");
    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf";

    if (!isImage && !isPdf) {
      setUploadError("يرجى رفع ملف صورة (JPG, PNG) أو ملف PDF فقط");
      return;
    }

    // حد أقصى 10 ميجابايت للصور (يتم ضغطها)، و5 ميجابايت لملفات PDF (حد السيرفر)
    if (isPdf && file.size > 5 * 1024 * 1024) {
      setUploadError("حجم ملف PDF يجب ألا يتجاوز 5 ميجابايت");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError("حجم الملف يجب ألا يتجاوز 10 ميجابايت");
      return;
    }

    setDocumentName(file.name);

    if (isImage) {
      try {
        // ضغط الصورة (ترجع File object)
        const compressedFile = await compressImage(file, 0.3, 800);
        setDocumentFile(compressedFile);
        
        // معاينة محلية سريعة
        const previewUrl = URL.createObjectURL(compressedFile);
        setDocumentPreview(previewUrl);
      } catch {
        setUploadError("فشل معالجة الصورة. يرجى المحاولة بملف آخر.");
      }
    } else {
      setDocumentFile(file);
      setDocumentPreview(null);
    }
  };

  const onSubmit = async (formData) => {
    // Ensure we have the correct user type and entity type
    const currentUserType = user?.userType || "buyer";
    const currentEntityType = watch("entityType");

    const data = {
      ...formData,
      userType: currentUserType,
      entityType: currentEntityType,
    };

    // Check if already submitted with valid data in this session
    if (submitted) {
      toast.info("طلبك قيد المراجعة حالياً");
      return;
    }

    // Buyer + Individual doesn't need document upload
    const needsDocument = !(
      currentUserType === "buyer" && currentEntityType === "individual"
    );

    if (needsDocument && !documentFile) {
      setUploadError("يرجى رفع الوثيقة المطلوبة أولاً قبل الإرسال");
      return;
    }

    try {
      const userId = user.id || user.uid;
      if (!userId) {
        toast.error("خطأ: لم يتم التعرف على هوية المستخدم. يرجى تسجيل الدخول مرة أخرى.");
        return;
      }

      // 1. Upload Document File to Firebase Storage first
      let documentUrl = "";
      if (needsDocument && documentFile) {
        try {
          const { uploadFile } = await import("../../services/storageService");
          const extension = documentFile.type === "application/pdf" ? "pdf" : "webp";
          const path = `verification/${userId}/doc_${Date.now()}.${extension}`;
          documentUrl = await uploadFile(documentFile, path);
        } catch (uploadErr) {
          console.error("Document upload to storage failed:", uploadErr);
          const msg = uploadErr?.message?.toLowerCase() || "";
          if (msg.includes("maximum allowed size") || msg.includes("too large") || uploadErr?.statusCode === "413") {
            toast.error("حجم المستند يتجاوز الحد المسموح به (5 ميجابايت). يرجى تصغير الملف والمحاولة مجدداً.");
          } else {
            toast.error("فشل رفع المستند إلى السيرفر. يرجى المحاولة لاحقاً.");
          }
          return;
        }
      }

      // بيانات التوثيق بدون الوثيقة (للحفظ في مستند المستخدم)
      const verificationMeta = {
        updatedAt: new Date().toISOString(),
        documentType:
          currentUserType === "seller" && currentEntityType === "individual"
            ? "workPermit"
            : "commercialRegistration",
        companyName: data.companyName || null,
        commercialRegNumber: data.commercialRegNumber || null,
        activityType: data.activityType || null,
        registeredName: data.registeredName || null,
        freelanceDocNumber: data.freelanceDocNumber || null,
        hasDocument: needsDocument && !!documentUrl,
        documentUrl: documentUrl,
        userType: currentUserType,
        entityType: currentEntityType,
      };

      const isAutoApproved =
        currentUserType === "buyer" && currentEntityType === "individual";

      const updateData = {
        entityType: currentEntityType,
        verificationStatus: isAutoApproved ? "approved" : "pending",
        verifiedIdentity: isAutoApproved,
        verificationData: verificationMeta,
      };

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          entity_type: currentEntityType,
          verification_status: updateData.verificationStatus,
          verified_identity: updateData.verifiedIdentity,
          verification_data: verificationMeta,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
      if (profileError) throw profileError;

      if (!isAutoApproved) {
        const requestId = crypto.randomUUID();
        const { error: requestError } = await supabase
          .from("identity_verification_requests")
          .insert({
            id: requestId,
            user_id: userId,
            user_email: user.email || "",
            full_name: user.fullName || "مستخدم",
            verification_data: {
              ...verificationMeta,
              documentBase64: documentUrl,
            },
            status: "pending",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        if (requestError) throw requestError;

        if (needsDocument && documentUrl) {
          const { error: docError } = await supabase
            .from("identity_documents")
            .insert({
              id: crypto.randomUUID(),
              request_id: requestId,
              document_url: documentUrl,
              document_type: verificationMeta.documentType,
              uploaded_at: new Date().toISOString(),
            });
          if (docError) {
            console.error("identity_documents write error:", docError);
          }
        }

        try {
          const requesterLabel =
            currentUserType === "seller"
              ? currentEntityType === "organization"
                ? "بائع (مؤسسة/شركة)"
                : "بائع (مستقل/أفراد)"
              : "مشتري (مؤسسة/شركة)";

          await createAdminNotification(
            "new_identity_request",
            `طلب توثيق هوية جديد (${requesterLabel}) بحاجة للمراجعة من ${user.fullName || "مستخدم"}`,
            {
              requestId: userId,
              senderName: user.fullName || "مستخدم",
            },
          );
        } catch (notifError) {
          console.warn("Admin notification failed:", notifError);
        }

        toast.success(
          "تم إرسال طلب التوثيق للمراجعة. سيتم إشعارك عند الاعتماد خلال ساعة.",
        );
        setSubmitted(true);
      } else {
        toast.success("تم توثيق هويتك بنجاح.");
        onClose();
      }

      if (onUpdate) onUpdate(updateData);
    } catch (error) {
      console.error("Verification error:", error);
      console.error("Error code:", error?.code);
      console.error("Error message:", error?.message);

      // رسائل خطأ أوضح حسب نوع الخطأ
      if (error?.code === "permission-denied" || error?.code === "PERMISSION_DENIED") {
        toast.error("ليس لديك صلاحية لتنفيذ هذا الإجراء. تأكد من تسجيل الدخول.");
      } else if (error?.message?.includes("exceeded") || error?.message?.includes("too large")) {
        toast.error("حجم البيانات كبير جداً. يرجى استخدام صورة أصغر.");
      } else if (error?.code === "not-found") {
        toast.error("لم يتم العثور على حساب المستخدم. يرجى تسجيل الدخول مرة أخرى.");
      } else if (error?.code === "unavailable") {
        toast.error("الخدمة غير متاحة حالياً. يرجى المحاولة لاحقاً.");
      } else {
        toast.error("حدث خطأ أثناء حفظ البيانات. يرجى المحاولة مرة أخرى.");
      }
    }
  };

  // Determine needed fields based on logic
  const showCommercialReg =
    (userType === "seller" && entityType === "organization") ||
    (userType === "buyer" && entityType === "organization");

  const showWorkPermit = userType === "seller" && entityType === "individual";

  // If Buyer + Individual -> No docs needed? Prompt said: "Buyer + Individual: Do not show any document fields"
  // But wait, section 3 says "After the user successfully fills all required fields... Update verifiedIdentity: true".
  // Does Buyer + Individual get auto-verified?
  // "3) Buyer + Individual: Do not show any document fields"
  // If no fields are shown, they just hit submit?
  // I will check if submit button should be enabled.

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col animate-slideUp"
            dir="rtl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gray-50">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <CheckCircle className="text-blue-600" />
                  إكمال الملف الشخصي وتوثيق الهوية
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  يرجى إكمال البيانات التالية لتفعيل حسابك والبدء في التعامل
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-red-500 transition-colors p-1"
              >
                <Close />
              </button>
            </div>

            {/* Form */}
            <div className="p-6 overflow-y-auto custom-scrollbar">
              {hasSubmittedWithData || submitted ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="w-20 h-20 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mb-4">
                    <Warning fontSize="large" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    طلب التوثيق قيد المراجعة
                  </h3>
                  <p className="text-gray-500 max-w-sm">
                    لقد قمت بإرسال طلب توثيق الهوية مسبقاً. يقوم الفريق المختص
                    بمراجعة طلبك حالياً، وسيتم إشعارك فور الانتهاء خلال ساعة.
                  </p>
                  <button
                    onClick={onClose}
                    className="mt-6 px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    إغلاق
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  {/* 1. Entity Type Selection */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-3">
                      نوع الكيان
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                      <label
                        className={`relative flex flex-col items-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
                          entityType === "individual"
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-gray-200 hover:border-blue-200"
                        }`}
                      >
                        <input
                          type="radio"
                          value="individual"
                          {...register("entityType")}
                          className="hidden"
                        />
                        <Person className="mb-2" fontSize="large" />
                        <span className="font-bold">أفراد</span>
                      </label>

                      <label
                        className={`relative flex flex-col items-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
                          entityType === "organization"
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-gray-200 hover:border-blue-200"
                        }`}
                      >
                        <input
                          type="radio"
                          value="organization"
                          {...register("entityType")}
                          className="hidden"
                        />
                        <Business className="mb-2" fontSize="large" />
                        <span className="font-bold">مؤسسة / شركة</span>
                      </label>
                    </div>
                  </div>

                  {/* Conditional Fields */}
                    {showCommercialReg && (
                      <div
                        className="space-y-4 animate-fadeIn"
                      >
                        {/* Commercial Reg Fields */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            اسم الشركة (كما في السجل التجاري)
                          </label>
                          <input
                            type="text"
                            {...register("companyName", {
                              required: "اسم الشركة مطلوب",
                            })}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                          {errors.companyName && (
                            <p className="text-red-500 text-xs">
                              {errors.companyName.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            رقم السجل التجاري
                          </label>
                          <input
                            type="text"
                            {...register("commercialRegNumber", {
                              required: "رقم السجل التجاري مطلوب",
                            })}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                          {errors.commercialRegNumber && (
                            <p className="text-red-500 text-xs">
                              {errors.commercialRegNumber.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            نوع النشاط
                          </label>
                          <input
                            type="text"
                            {...register("activityType", {
                              required: "نوع النشاط مطلوب",
                            })}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                          {errors.activityType && (
                            <p className="text-red-500 text-xs">
                              {errors.activityType.message}
                            </p>
                          )}
                        </div>

                        {/* File Upload */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            صورة السجل التجاري
                          </label>
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 hover:border-blue-400 transition-all text-gray-500"
                          >
                            {documentPreview ? (
                              <img
                                src={documentPreview}
                                className="h-32 object-contain mb-2"
                                alt="Selected"
                              />
                            ) : documentName ? (
                              <div className="flex flex-col items-center text-blue-600">
                                <Description fontSize="large" />
                                <span className="font-semibold mt-1">
                                  {documentName}
                                </span>
                              </div>
                            ) : (
                              <>
                                <CloudUpload
                                  className="mb-2 text-gray-400"
                                  fontSize="large"
                                />
                                <span className="text-sm">
                                  اضغط لرفع صورة أو ملف PDF
                                </span>
                              </>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            ref={fileInputRef}
                            className="hidden"
                            onChange={handleFileChange}
                          />
                          {uploadError && (
                            <p className="text-red-500 text-xs mt-1">
                              {uploadError}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {showWorkPermit && (
                      <div
                        className="space-y-4 animate-fadeIn"
                      >
                        {/* Work Permit Fields */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            الاسم (كما في وثيقة العمل الحر)
                          </label>
                          <input
                            type="text"
                            {...register("registeredName", {
                              required: "الاسم مطلوب",
                            })}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                          {errors.registeredName && (
                            <p className="text-red-500 text-xs">
                              {errors.registeredName.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            رقم وثيقة العمل الحر
                          </label>
                          <input
                            type="text"
                            {...register("freelanceDocNumber", {
                              required: "رقم وثيقة العمل الحر مطلوب",
                            })}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                          {errors.freelanceDocNumber && (
                            <p className="text-red-500 text-xs">
                              {errors.freelanceDocNumber.message}
                            </p>
                          )}
                        </div>

                        {/* File Upload */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            وثيقة العمل الحر
                          </label>
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 hover:border-blue-400 transition-all text-gray-500"
                          >
                            {documentPreview ? (
                              <img
                                src={documentPreview}
                                className="h-32 object-contain mb-2"
                                alt="Selected"
                              />
                            ) : documentName ? (
                              <div className="flex flex-col items-center text-blue-600">
                                <Description fontSize="large" />
                                <span className="font-semibold mt-1">
                                  {documentName}
                                </span>
                              </div>
                            ) : (
                              <>
                                <CloudUpload
                                  className="mb-2 text-gray-400"
                                  fontSize="large"
                                />
                                <span className="text-sm">
                                  اضغط لرفع صورة أو ملف PDF
                                </span>
                              </>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            ref={fileInputRef}
                            className="hidden"
                            onChange={handleFileChange}
                          />
                          {uploadError && (
                            <p className="text-red-500 text-xs mt-1">
                              {uploadError}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {userType === "buyer" && entityType === "individual" && (
                      <div className="p-4 bg-green-50 text-green-700 rounded-lg flex items-center gap-2">
                        <CheckCircle />
                        <span>
                          لا يلزم تقديم أي وثائق إضافية للأفراد طالبي الخدمة. يمكنك
                          المتابعة مباشرة.
                        </span>
                      </div>
                    )}

                  {/* Footer Actions */}
                  <div className="pt-4 border-t border-gray-100 flex gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold transition-colors"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-3 px-4 bg-main hover:bg-main-muted text-white rounded-xl font-bold transition-colors disabled:opacity-70 shadow-lg shadow-main/20 hover:shadow-xl"
                    >
                      {isSubmitting ? "جاري التوثيق..." : "حفظ وتوثيق"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CompleteProfileModal;
