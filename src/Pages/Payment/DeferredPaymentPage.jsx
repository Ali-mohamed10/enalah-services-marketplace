import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  fetchOrder,
  submitDeferredPaymentDocument,
  createAdminNotification,
} from "../../services/firebaseService";
import { paymentService } from "../../services/paymentService";
import {
  CreditCard,
  AccountBalance,
  UploadFile,
  CheckCircle,
  ArrowBack,
  Schedule,
  ContentCopy,
  Description,
  Warning,
} from "@mui/icons-material";

/**
 * DeferredPaymentPage Component
 * Allows buyer to pay for a deferred payment order after service delivery.
 * Options: Pay by card (PayTabs) or upload bank transfer document.
 */
const DeferredPaymentPage = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("card"); // "card" | "transfer"
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [cardLoading, setCardLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [copied, setCopied] = useState(null);

  const fileInputRef = useRef(null);

  // Bank account details
  const bankDetails = useMemo(
    () => ({
      accountNumber: "119000010006087107283",
      iban: "SA9380000119608017107283",
    }),
    [],
  );

  // Fetch order details
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth/signin");
      return;
    }

    const loadOrder = async () => {
      try {
        const orderData = await fetchOrder(orderId);
        if (!orderData) {
          setToast({ message: "الطلب غير موجود", type: "error" });
          return;
        }
        // Verify buyer owns this order
        if (orderData.buyerId !== user.uid) {
          setToast({ message: "غير مصرح لك بالوصول لهذا الطلب", type: "error" });
          return;
        }
        setOrder(orderData);

        // Check if already paid
        if (
          orderData.deferredPaymentStatus === "paid_card" ||
          orderData.deferredPaymentStatus === "paid_transfer" ||
          orderData.deferredPaymentStatus === "confirmed"
        ) {
          setSubmitted(true);
        }
      } catch (error) {
        console.error("Error fetching order:", error);
        setToast({ message: "حدث خطأ أثناء تحميل بيانات الطلب", type: "error" });
      } finally {
        setLoading(false);
      }
    };

    loadOrder();
  }, [orderId, user, authLoading, navigate]);

  // Calculate deferred amount
  const deferredAmount = useMemo(() => {
    if (!order) return 0;
    return Number(order.amount);
  }, [order]);

  // Copy to clipboard
  const handleCopy = useCallback(
    (text, field) => {
      navigator.clipboard.writeText(text);
      setCopied(field);
      setTimeout(() => setCopied(null), 2000);
    },
    [],
  );

  // Handle file selection
  const handleFileChange = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setToast({ message: "حجم الملف يجب أن لا يتجاوز 10 ميجا", type: "error" });
      return;
    }

    setSelectedFile(file);

    // Create preview for images
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onloadend = () => setFilePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  }, []);

  // Handle card payment
  const handleCardPayment = useCallback(async () => {
    if (!order || cardLoading) return;
    setCardLoading(true);

    try {
      const paymentOrderId = `DEFERRED_${orderId}_${Date.now()}`;
      localStorage.setItem("lastOrderId", paymentOrderId);

      const paymentData = {
        orderId: paymentOrderId,
        buyerId: user.uid,
        sellerId: order.sellerId || "PLATFORM",
        amount: deferredAmount,
        totalAmount: deferredAmount,
        taxAmount: 0,
        taxRate: 0,
        description: `سداد خدمة مؤجلة: ${order.serviceTitle || "خدمة"}`,
        type: "deferred_payment_settlement",
        originalOrderId: orderId,
      };

      // Create payment order and get redirect URL
      const redirectUrl = await paymentService.initiatePayment(paymentData);

      if (!redirectUrl || !redirectUrl.startsWith("http")) {
        throw new Error("رابط الدفع غير صالح");
      }

      // Notify admin
      await createAdminNotification(
        "deferred_payment_received",
        `قام المشتري بسداد مبلغ ${deferredAmount.toFixed(2)} ريال عن خدمة "${order.serviceTitle || "خدمة"}" عبر البطاقة`,
        {
          orderId: orderId,
          buyerId: user.uid,
          deferredAmount: deferredAmount,
        },
      );

      window.location.href = redirectUrl;
    } catch (error) {
      console.error("Card payment error:", error);
      setToast({
        message: error.message || "فشل إنشاء طلب الدفع",
        type: "error",
      });
      setCardLoading(false);
    }
  }, [order, orderId, user, deferredAmount, cardLoading]);

  // Handle document submission
  const handleSubmitDocument = useCallback(async () => {
    if (!selectedFile || !order || uploading) return;
    setUploading(true);

    try {
      const { uploadFile } = await import("../../services/storageService");
      const path = `verification/${orderId}_deferred_${Date.now()}_${selectedFile.name}`;
      const downloadUrl = await uploadFile(selectedFile, path);

      await submitDeferredPaymentDocument(
        orderId,
        user.uid,
        downloadUrl,
        selectedFile.name,
      );

      setSubmitted(true);
      setToast({
        message: "تم إرسال المستند بنجاح! سيتم مراجعته من قبل الإدارة.",
        type: "success",
      });
    } catch (error) {
      console.error("Document upload error:", error);
      setToast({
        message: error.message || "فشل رفع المستند",
        type: "error",
      });
    } finally {
      setUploading(false);
    }
  }, [selectedFile, order, orderId, user, uploading]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50" dir="rtl">
        <div className="text-center">
          <Warning className="text-red-500 mb-4" style={{ fontSize: 60 }} />
          <h2 className="text-xl font-bold text-gray-800 mb-2">الطلب غير موجود</h2>
          <button
            onClick={() => navigate("/orders")}
            className="px-6 py-3 bg-main text-white rounded-xl font-bold hover:bg-main-muted transition-colors shadow-md shadow-main/20"
          >
            العودة للطلبات
          </button>
        </div>
      </div>
    );
  }

  // Already paid
  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-8 px-4" dir="rtl">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="text-green-600" style={{ fontSize: 48 }} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">
            {order.deferredPaymentStatus === "paid_transfer"
              ? "تم إرسال المستند بنجاح"
              : "تم السداد بنجاح"}
          </h2>
          <p className="text-gray-500 mb-6">
            {order.deferredPaymentStatus === "paid_transfer"
              ? "سيتم مراجعة مستند التحويل من قبل الإدارة."
              : "شكراً لك، تم تأكيد الدفع."}
          </p>
          <button
            onClick={() => navigate("/orders")}
            className="w-full py-3 bg-main text-white font-bold rounded-xl hover:bg-main-muted transition-colors shadow-md shadow-main/20"
          >
            العودة للطلبات
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-gray-50 to-amber-50/30 py-8 px-4 sm:px-6 lg:px-8"
      dir="rtl"
    >
      <div className="max-w-2xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
        >
          <ArrowBack fontSize="small" />
          <span>رجوع</span>
        </button>

        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-amber-100 rounded-xl">
              <Schedule className="text-amber-600 text-2xl" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">سداد مبلغ الخدمة</h1>
              <p className="text-gray-500 text-sm mt-1">
                الدفع بعد الإنجاز (للجمعيات)
              </p>
            </div>
          </div>

          {/* Order Summary */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
            <p className="text-sm text-gray-500 mb-1">الخدمة</p>
            <p className="font-bold text-gray-900 mb-3">
              {order.serviceTitle || "خدمة"}
            </p>
            <div className="mt-2 border-t border-gray-200 flex justify-between items-center">
              <span className="text-gray-800 font-bold">المبلغ المطلوب:</span>
              <span className="font-bold text-amber-800 text-xl">
                {deferredAmount.toFixed(2)} ريال
              </span>
            </div>
          </div>
        </div>

        {/* Payment Method Tabs */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-1.5 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("card")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold transition-all ${
                activeTab === "card"
                  ? "bg-main text-white shadow-lg shadow-main/20"
                  : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              <CreditCard fontSize="small" />
              الدفع بالبطاقة
            </button>
            <button
              onClick={() => setActiveTab("transfer")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold transition-all ${
                activeTab === "transfer"
                  ? "bg-green-600 text-white shadow-lg shadow-green-600/20"
                  : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              <AccountBalance fontSize="small" />
              تحويل بنكي
            </button>
          </div>
        </div>

        {/* Card Payment */}
        {activeTab === "card" && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-main-soft rounded-full flex items-center justify-center mx-auto mb-4">
                <CreditCard className="text-main" style={{ fontSize: 32 }} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                الدفع بالبطاقة الائتمانية
              </h3>
              <p className="text-sm text-gray-500">
                سيتم توجيهك لبوابة الدفع الآمنة لإتمام السداد
              </p>
            </div>

            <div className="bg-main-soft p-4 rounded-xl mb-6 border border-main/20">
              <div className="flex justify-between items-center">
                <span className="text-main font-medium">المبلغ المطلوب:</span>
                <span className="text-2xl font-bold text-main">
                  {deferredAmount.toFixed(2)} ريال
                </span>
              </div>
            </div>

            <button
              onClick={handleCardPayment}
              disabled={cardLoading}
              className="w-full py-4 bg-main hover:bg-main-muted text-white font-bold rounded-xl shadow-lg shadow-main/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {cardLoading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  جاري التحويل لبوابة الدفع...
                </>
              ) : (
                <>
                  <CreditCard />
                  ادفع الآن {deferredAmount.toFixed(2)} ريال
                </>
              )}
            </button>
          </div>
        )}

        {/* Bank Transfer */}
        {activeTab === "transfer" && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AccountBalance className="text-green-600" style={{ fontSize: 32 }} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                التحويل البنكي
              </h3>
              <p className="text-sm text-gray-500">
                حوّل المبلغ للحساب التالي وارفق إيصال التحويل
              </p>
            </div>

            {/* Bank Details */}
            <div className="bg-green-50 p-5 rounded-xl mb-6 border border-green-200 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-green-700 font-medium text-sm">المبلغ المطلوب:</span>
                <span className="text-xl font-bold text-green-800">
                  {deferredAmount.toFixed(2)} ريال
                </span>
              </div>

              <div className="border-t border-green-200 pt-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-xs text-green-600 mb-0.5">رقم الحساب</p>
                    <p className="font-mono text-sm font-bold text-gray-900 select-all">
                      {bankDetails.accountNumber}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopy(bankDetails.accountNumber, "account")}
                    className="p-2 hover:bg-green-100 rounded-lg transition-colors"
                    title="نسخ رقم الحساب"
                  >
                    {copied === "account" ? (
                      <CheckCircle className="text-green-600" fontSize="small" />
                    ) : (
                      <ContentCopy className="text-green-600" fontSize="small" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-green-600 mb-0.5">IBAN</p>
                    <p className="font-mono text-sm font-bold text-gray-900 select-all">
                      {bankDetails.iban}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopy(bankDetails.iban, "iban")}
                    className="p-2 hover:bg-green-100 rounded-lg transition-colors"
                    title="نسخ IBAN"
                  >
                    {copied === "iban" ? (
                      <CheckCircle className="text-green-600" fontSize="small" />
                    ) : (
                      <ContentCopy className="text-green-600" fontSize="small" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* File Upload */}
            <div className="mb-6">
              <label className="block text-sm font-bold text-gray-700 mb-2">
                إرفاق إيصال التحويل <span className="text-red-500">*</span>
              </label>

              <div
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  selectedFile
                    ? "border-green-300 bg-green-50"
                    : "border-gray-300 hover:border-amber-400 hover:bg-amber-50"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*,.pdf"
                  className="hidden"
                />

                {selectedFile ? (
                  <div>
                    {filePreview ? (
                      <img
                        src={filePreview}
                        alt="معاينة المستند"
                        className="w-32 h-32 object-cover rounded-lg mx-auto mb-3"
                      />
                    ) : (
                      <Description
                        className="text-green-600 mx-auto mb-3"
                        style={{ fontSize: 48 }}
                      />
                    )}
                    <p className="text-sm font-bold text-green-700">{selectedFile.name}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    <p className="text-xs text-main font-semibold mt-2">اضغط لتغيير الملف</p>
                  </div>
                ) : (
                  <div>
                    <UploadFile
                      className="text-gray-400 mx-auto mb-3"
                      style={{ fontSize: 48 }}
                    />
                    <p className="text-sm font-bold text-gray-600">
                      اضغط لرفع إيصال التحويل
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      صورة أو PDF (بحد أقصى 10 ميجا)
                    </p>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleSubmitDocument}
              disabled={!selectedFile || uploading}
              className="w-full py-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-lg shadow-green-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  جاري رفع المستند...
                </>
              ) : (
                <>
                  <UploadFile />
                  إرسال مستند التحويل
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[100] px-6 py-3 rounded-lg shadow-xl flex items-center gap-3 ${
            toast.type === "error"
              ? "bg-red-600 text-white"
              : "bg-gray-900 text-white"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle className="text-green-400" />
          ) : (
            <Warning className="text-yellow-400" />
          )}
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default DeferredPaymentPage;
