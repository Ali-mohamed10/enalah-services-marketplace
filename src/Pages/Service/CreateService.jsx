import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import ServiceForm from "../../Components/ServiceForm/ServiceForm";
import { toast } from "react-toastify";
import SEO from "../../Components/SEO/SEO";
import { getFirestoreErrorMessageAr } from "../../utils/firebaseErrors";
import { trackServiceCreated } from "../../utils/analytics";

const CreateService = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (userData && userData.userType === "seller" && !userData.verifiedIdentity) {
      toast.warning("يجب اكمال الملف وتوثيق الهوية أولاً قبل إضافة خدمة جديدة");
      navigate(`/user/${userData.username}`);
    }
  }, [userData, navigate]);

  const handleCreateService = async (serviceData) => {
    try {
      const isBuyer = userData?.userType === "buyer";
      const serviceId = serviceData.id;
      const username = userData?.username || user.email.split("@")[0];
      const status = isBuyer ? "pending_verification" : "published";
      const now = new Date().toISOString();

      const { error: serviceError } = await supabase.from("services").upsert({
        id: serviceId,
        user_id: user.uid,
        username,
        title: serviceData.title,
        description: serviceData.description || null,
        price: serviceData.price != null ? String(serviceData.price) : null,
        price_number:
          typeof serviceData.priceNumber === "number"
            ? serviceData.priceNumber
            : Number(serviceData.price) || null,
        delivery_time: serviceData.deliveryTime || null,
        category: serviceData.category || null,
        categories: serviceData.categories || [],
        main_category: serviceData.mainCategory || null,
        features: serviceData.features || [],
        receive: serviceData.receive || [],
        cover_image_url:
          serviceData.coverImageUrl || serviceData.coverImageBase64 || null,
        gallery_image_urls:
          serviceData.galleryImageUrls ||
          serviceData.galleryImageBase64 ||
          [],
        verification_document_url:
          serviceData.verificationDocumentUrl ||
          serviceData.verificationDocumentBase64 ||
          null,
        status,
        created_at: now,
        updated_at: now,
      });
      if (serviceError) throw serviceError;

      trackServiceCreated({
        serviceId,
        title: serviceData.title,
        category: serviceData.category || serviceData.mainCategory,
        price: Number(serviceData.price || 0),
      });

      if (isBuyer) {
        const { error: verError } = await supabase
          .from("service_verification_requests")
          .insert({
            id: crypto.randomUUID(),
            service_id: serviceId,
            user_id: user.uid,
            user_email: user.email,
            full_name: userData.fullName || userData.username,
            service_title: serviceData.title,
            verification_document_url:
              serviceData.verificationDocumentUrl ||
              serviceData.verificationDocumentBase64 ||
              null,
            status: "pending",
            created_at: now,
            updated_at: now,
          });
        if (verError) throw verError;

        await supabase.from("notifications").insert({
          id: crypto.randomUUID(),
          user_id: "admin",
          type: "new_service_review",
          message: `طلب مراجعة خدمة جديد من ${userData.fullName || userData.username}`,
          service_id: serviceId,
          role: "admin",
          read: false,
          created_at: now,
        });

        toast.info("تم إرسال الخدمة للمراجعة! سيتم مراجعتها خلال ساعة.", {
          autoClose: 4000,
        });
      } else {
        toast.success("تم نشر الخدمة بنجاح! جاري التحويل للملف الشخصي...", {
          autoClose: 2000,
        });
      }
      setTimeout(() => {
        navigate(`/user/${username}?tab=services`);
      }, 2000);
    } catch (err) {
      console.error("Error creating service:", err);
      const friendlyMessage = getFirestoreErrorMessageAr(err);
      toast.error(friendlyMessage);
      throw err;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <SEO
        title="إضافة خدمة جديدة | منصة إنالة"
        description="أضف خدمتك الإدارية أو المهنية على منصة إنالة وابدأ في استقبال طلبات العملاء وزيادة أرباحك في السوق السعودي."
        canonicalUrl="/service/create"
        noIndex={true}
      />
      <ServiceForm
        mode="create"
        onSubmit={handleCreateService}
        userData={userData}
      />
    </div>
  );
};

export default CreateService;
