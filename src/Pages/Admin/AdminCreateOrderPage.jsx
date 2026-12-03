import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminUsersPage from "./AdminUsersPage";
import AdminServicesPage from "./AdminServicesPage";
import ServiceForm from "../../Components/ServiceForm/ServiceForm";
import {
  HiCheckCircle,
  HiChevronLeft,
  HiChevronRight,
  HiUser,
  HiBriefcase,
  HiCurrencyDollar,
  HiOutlineUserAdd,
  HiDocumentText,
  HiPlus
} from "react-icons/hi";
import { toast } from "react-toastify";
import { supabase } from "../../lib/supabaseClient";
import { generateOrderNumber } from "../../utils/orderNumberGenerator";
import {
  getFinancialSettingsSync,
  subscribeToFinancialSettings,
} from "../../services/platformSettingsService";

const STEPS = [
  { id: 1, title: "اختيار المشتري", icon: HiUser },
  { id: 2, title: "اختيار الخدمة", icon: HiBriefcase },
  { id: 3, title: "المراجعة والتأكيد", icon: HiCurrencyDollar },
];

const AdminCreateOrderPage = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [financialSettings, setFinancialSettings] = useState(getFinancialSettingsSync());

  useEffect(() => {
    const unsubscribe = subscribeToFinancialSettings((settings) => {
      if (settings) {
        setFinancialSettings(settings);
      }
    });
    return () => unsubscribe();
  }, []);

  // Selections
  const [buyer, setBuyer] = useState(null);
  const [seller, setSeller] = useState(null);
  const [service, setService] = useState(null);

  // UI state for step 2
  const [serviceMode, setServiceMode] = useState("existing"); // "existing" or "new"
  const [newServiceSeller, setNewServiceSeller] = useState(null);

  // Review step state
  const [amount, setAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNext = () => {
    if (currentStep === 1 && !buyer) {
      toast.error("الرجاء اختيار المشتري أولاً");
      return;
    }
    if (currentStep === 2) {
      if (serviceMode === "existing" && !service) {
        toast.error("الرجاء اختيار الخدمة أولاً");
        return;
      }
      if (serviceMode === "new" && !service) {
        toast.error("الرجاء إكمال إنشاء الخدمة أولاً");
        return;
      }
    }
    setCurrentStep((prev) => Math.min(prev + 1, STEPS.length));
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleServiceFormSubmit = async (serviceData) => {
    try {
      setIsSubmitting(true);
      const now = new Date().toISOString();
      const newService = {
        ...serviceData,
        userId: newServiceSeller.id,
        username: newServiceSeller.username,
        status: "published",
        createdAt: now,
      };

      const { error } = await supabase.from("services").upsert({
        id: serviceData.id,
        user_id: newServiceSeller.id,
        username: newServiceSeller.username,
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
          serviceData.galleryImageUrls || serviceData.galleryImageBase64 || [],
        verification_document_url:
          serviceData.verificationDocumentUrl ||
          serviceData.verificationDocumentBase64 ||
          null,
        status: "published",
        created_at: now,
        updated_at: now,
      });
      if (error) throw error;

      toast.success("تم إنشاء الخدمة بنجاح");
      setService(newService);
      setSeller(newServiceSeller);
      setCurrentStep(3);
    } catch (err) {
      console.error(err);
      toast.error("حدث خطأ أثناء إنشاء الخدمة");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateOrder = async () => {
    if (!amount || isNaN(parseFloat(amount))) {
      toast.error("الرجاء إدخال مبلغ صحيح");
      return;
    }

    try {
      setIsSubmitting(true);
      
      const orderAmount = parseFloat(amount);
      const vatPct = financialSettings?.vatPercentage ?? 15;
      const taxRate = vatPct / 100;
      const taxAmount = orderAmount * taxRate;
      const totalAmount = orderAmount + taxAmount;
      
      const orderId = crypto.randomUUID();
      const orderNumber = await generateOrderNumber();
      const now = new Date().toISOString();

      const { error } = await supabase.from("orders").insert({
        id: orderId,
        order_number: orderNumber,
        amount: orderAmount,
        tax_rate: taxRate,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        buyer_id: buyer.id,
        seller_id: seller.id,
        service_id: service.id,
        service_title: service.title,
        description: `شراء خدمة: ${service.title}`,
        type: "purchase",
        status: "pending",
        created_at: now,
        updated_at: now,
      });
      if (error) throw error;

      toast.success("تم إنشاء الطلب بنجاح!");
      navigate(`/admin/order/${orderId}`);
    } catch (err) {
      console.error(err);
      toast.error("حدث خطأ أثناء إنشاء الطلب");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8" dir="rtl">
      <div className="max-w-7xl mx-auto">
        
        {/* Header & Stepper */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">إنشاء طلب جديد</h1>
          
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 right-0 top-1/2 h-1 bg-gray-200 -z-10 -translate-y-1/2"></div>
            <div className="absolute right-0 top-1/2 h-1 bg-main -z-10 -translate-y-1/2 transition-all duration-300" style={{ width: `${((currentStep - 1) / (STEPS.length - 1)) * 100}%` }}></div>
            
            {STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              
              // A step is clickable if it's step 1, or step 2 (when buyer is selected), or step 3 (when both buyer and service are selected)
              const isClickable = 
                step.id === 1 || 
                (step.id === 2 && buyer) || 
                (step.id === 3 && buyer && service);
              
              return (
                <div 
                  key={step.id} 
                  onClick={() => isClickable && setCurrentStep(step.id)}
                  className={`flex flex-col items-center gap-2 bg-gray-50 px-2 select-none transition-all ${
                    isClickable ? "cursor-pointer group" : "cursor-not-allowed opacity-60"
                  }`}
                >
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all duration-300 ${
                    isActive ? "bg-main text-white shadow-lg ring-4 ring-main-soft" :
                    isCompleted ? "bg-main text-white group-hover:bg-main-muted" :
                    isClickable ? "bg-white border-2 border-main text-main group-hover:bg-main-soft" :
                    "bg-white border-2 border-gray-300 text-gray-400"
                  }`}>
                    {isCompleted ? <HiCheckCircle className="w-6 h-6" /> : <Icon className="w-6 h-6" />}
                  </div>
                  <span className={`text-sm font-bold transition-colors ${
                    isActive ? "text-main" : 
                    isCompleted ? "text-gray-900" : 
                    isClickable ? "text-gray-600 group-hover:text-main" : 
                    "text-gray-400"
                  }`}>
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="bg-white shadow-sm border border-gray-200 rounded-2xl overflow-hidden mb-6">
          
          {/* Step 1: Select Buyer */}
          {currentStep === 1 && (
            <div className="animate-fade-in">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">اختر المشتري</h2>
                  <p className="text-sm text-gray-600 mt-1">قم بتحديد المشتري الذي سيتم إنشاء الطلب لصالحه.</p>
                </div>
                {buyer && (
                  <div className="flex items-center gap-3 bg-blue-50 text-blue-700 px-4 py-2 rounded-lg">
                    <HiCheckCircle className="w-5 h-5" />
                    <span className="font-bold">تم اختيار: {buyer.fullName}</span>
                  </div>
                )}
              </div>
              <div className="p-0">
                <AdminUsersPage 
                  selectionMode={true} 
                  filterType="buyer" 
                  onUserSelect={(user) => {
                    setBuyer(user);
                    // Auto advance
                    setTimeout(() => setCurrentStep(2), 300);
                  }} 
                />
              </div>
            </div>
          )}

          {/* Step 2: Select/Create Service */}
          {currentStep === 2 && (
            <div className="animate-fade-in">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-xl font-bold text-gray-900 mb-1">اختر الخدمة</h2>
                <p className="text-sm text-gray-600 mb-6">اختر خدمة موجودة من المنصة أو قم بإنشاء خدمة جديدة لمقدم خدمة معين.</p>
                
                <div className="flex gap-4">
                  <button
                    onClick={() => setServiceMode("existing")}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 transition-all font-bold ${
                      serviceMode === "existing" ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-200 hover:border-gray-300 text-gray-600"
                    }`}
                  >
                    <HiDocumentText className="w-5 h-5" />
                    اختيار خدمة موجودة
                  </button>
                  <button
                    onClick={() => setServiceMode("new")}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 transition-all font-bold ${
                      serviceMode === "new" ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-200 hover:border-gray-300 text-gray-600"
                    }`}
                  >
                    <HiPlus className="w-5 h-5" />
                    إنشاء خدمة جديدة
                  </button>
                </div>
                
                {serviceMode === "existing" && service && (
                  <div className="mt-4 flex items-center gap-3 bg-blue-50 text-blue-700 px-4 py-2 rounded-lg">
                    <HiCheckCircle className="w-5 h-5" />
                    <span className="font-bold">تم اختيار الخدمة: {service.title}</span>
                  </div>
                )}
              </div>
              
              <div className="p-0">
                {serviceMode === "existing" ? (
                  <AdminServicesPage 
                    selectionMode={true} 
                    onServiceSelect={(selectedService) => {
                      setService(selectedService);
                      setSeller({ id: selectedService.userId }); 
                      // Auto advance
                      setTimeout(() => setCurrentStep(3), 300);
                    }} 
                  />
                ) : (
                  <div className="p-6 bg-gray-50">
                    {!newServiceSeller ? (
                      <div className="bg-white p-6 rounded-xl border border-gray-200">
                        <h3 className="text-lg font-bold mb-4 text-gray-800">أولاً: اختر مقدم خدمة لإضافة الخدمة باسمه</h3>
                        <div className="border border-gray-200 rounded-xl overflow-hidden">
                          <AdminUsersPage 
                            selectionMode={true} 
                            filterType="seller" 
                            onUserSelect={(user) => setNewServiceSeller(user)} 
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                        <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-blue-50/50">
                          <div className="flex items-center gap-3 text-blue-800">
                            <HiOutlineUserAdd className="w-6 h-6" />
                            <div>
                              <p className="text-sm text-blue-600">سيتم إنشاء الخدمة نيابة عن مقدم الخدمة:</p>
                              <p className="font-bold text-lg">{newServiceSeller.fullName}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => setNewServiceSeller(null)}
                            className="text-sm font-bold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors border border-red-200"
                          >
                            تغيير مقدم الخدمة
                          </button>
                        </div>
                        <div className="p-2">
                          <ServiceForm 
                            mode="create" 
                            adminMode={true} 
                            adminUserId={newServiceSeller.id}
                            onSubmit={handleServiceFormSubmit} 
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Review */}
          {currentStep === 3 && (
            <div className="p-6 md:p-10 animate-fade-in">
              <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">مراجعة وتأكيد الطلب</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                {/* Users info */}
                <div className="space-y-6">
                  <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                    <h3 className="text-sm font-bold text-gray-500 mb-3 flex items-center gap-2">
                      <HiUser className="w-5 h-5" />
                      بيانات المشتري
                    </h3>
                    <p className="text-lg font-bold text-gray-900">{buyer?.fullName}</p>
                    <p className="text-sm text-gray-600 mt-1" dir="ltr">{buyer?.email}</p>
                  </div>
                  
                  <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                    <h3 className="text-sm font-bold text-gray-500 mb-3 flex items-center gap-2">
                      <HiOutlineUserAdd className="w-5 h-5" />
                      بيانات مقدم الخدمة
                    </h3>
                    <p className="text-lg font-bold text-gray-900">{seller?.fullName || "تم تحديده تلقائياً من الخدمة"}</p>
                    <p className="text-sm text-gray-500 mt-1">ID: {seller?.id}</p>
                  </div>
                </div>
                
                {/* Service info & Pricing */}
                <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-gray-500 mb-3 flex items-center gap-2">
                      <HiBriefcase className="w-5 h-5" />
                      تفاصيل الخدمة
                    </h3>
                    <p className="text-lg font-bold text-gray-900">{service?.title}</p>
                    {service?.price && (
                      <p className="text-sm font-bold text-blue-600 mt-2">
                        السعر الأصلي:{" "}
                        {service.price === "تطوع"
                          ? "تطوع (مجانية)"
                          : isNaN(Number(service.price)) || Number(service.price) <= 0
                            ? "التواصل أولاً"
                            : `${service.price} ر.س`}
                      </p>
                    )}
                  </div>
                  
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <label className="block text-sm font-bold text-gray-700 mb-2">مبلغ الطلب الفعلي (قبل الضريبة)</label>
                    <div className="relative">
                      <input 
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="مثال: 7000"
                        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:blue-500 outline-none text-xl font-bold"
                      />
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">ر.س</span>
                    </div>
                    
                    {amount && !isNaN(parseFloat(amount)) && (
                      <div className="mt-4 space-y-2 text-sm bg-white p-4 rounded-lg border border-gray-100">
                        <div className="flex justify-between text-gray-600">
                          <span>قيمة الضريبة ({financialSettings?.vatPercentage ?? 15}%):</span>
                          <span className="font-bold" dir="ltr">
                            + {(parseFloat(amount) * ((financialSettings?.vatPercentage ?? 15) / 100)).toFixed(2)} ر.س
                          </span>
                        </div>
                        <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t border-gray-100 mt-2">
                          <span>الإجمالي المطلوب:</span>
                          <span dir="ltr">
                            {(parseFloat(amount) * (1 + (financialSettings?.vatPercentage ?? 15) / 100)).toFixed(2)} ر.س
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-4">
          <button
            onClick={handleBack}
            disabled={currentStep === 1 || isSubmitting}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-colors ${
              currentStep === 1 || isSubmitting
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 shadow-sm"
            }`}
          >
            <HiChevronRight className="w-5 h-5" />
            السابق
          </button>
          
          {currentStep < STEPS.length ? (
            <button
              onClick={handleNext}
              className="flex items-center gap-2 px-8 py-3 bg-main text-white rounded-xl font-bold hover:bg-main-muted transition-colors shadow-lg shadow-main/20"
            >
              التالي
              <HiChevronLeft className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={handleCreateOrder}
              disabled={isSubmitting || !amount}
              className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-colors shadow-lg shadow-green-200 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  جاري الإنشاء...
                </>
              ) : (
                <>
                  <HiCheckCircle className="w-5 h-5" />
                  تأكيد وإنشاء الطلب
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminCreateOrderPage;
