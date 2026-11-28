import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Favorite,
  FavoriteBorder,
  Edit,
  Delete,
  ShoppingCart,
  Warning,
  AccountBalanceWallet,
  Schedule,
} from "@mui/icons-material";

import {
  deleteService,
  purchaseServiceWithWallet,
  purchaseServiceDeferred,
  validateDiscountCode,
} from "../../services/firebaseService";
import { paymentService } from "../../services/paymentService";
import { useAuth } from "../../context/AuthContext";
import ContactSellerButton from "../Common/ContactSellerButton";
import {
  getFinancialSettingsSync,
  subscribeToFinancialSettings,
  calculateOrderPricing,
} from "../../services/platformSettingsService";

/**
 * ServiceActions Component
 * Handles purchase, favorites, and owner actions for a service
 */
const ServiceActions = ({ service, user, isOwner }) => {
  const navigate = useNavigate();
  const [loadingPurchase, setLoadingPurchase] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [showDeferredModal, setShowDeferredModal] = useState(false);
  const [pledgeChecked, setPledgeChecked] = useState(false);
  const [printQuoteChecked, setPrintQuoteChecked] = useState(false);

  const [discountCodeInput, setDiscountCodeInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState({ valid: false, percentage: 0, code: "" });
  const [validatingDiscount, setValidatingDiscount] = useState(false);
  const [financialSettings, setFinancialSettings] = useState(getFinancialSettingsSync());

  const { userData } = useAuth();

  // Subscribe to realtime changes of platform profit & VAT
  useEffect(() => {
    const unsubscribe = subscribeToFinancialSettings((settings) => {
      if (settings) {
        setFinancialSettings(settings);
      }
    });
    return () => unsubscribe();
  }, []);

  // Dynamic calculations for pricing breakdown
  const pricing = useMemo(() => {
    return calculateOrderPricing(
      service?.price,
      appliedDiscount.valid ? appliedDiscount.percentage : 0,
      financialSettings
    );
  }, [service?.price, appliedDiscount, financialSettings]);

  const isTextPrice = pricing.isText;
  const originalPrice = pricing.originalPrice;
  const discountAmount = pricing.discountAmount;

  const displayBasePrice = isTextPrice ? originalPrice : (isOwner ? originalPrice : pricing.buyerBasePrice);
  const displayTax = isTextPrice ? 0 : (isOwner ? 0 : pricing.taxAmount);
  const displayTotal = isTextPrice ? 0 : (isOwner ? originalPrice : pricing.totalAmount);

  const deferredBasePrice = isTextPrice ? 0 : pricing.buyerBasePrice;
  const deferredTax = isTextPrice ? 0 : pricing.taxAmount;
  const deferredTotal = isTextPrice ? 0 : pricing.totalAmount;

  // Reset pledge state when deferred modal closes
  useEffect(() => {
    if (!showDeferredModal) {
      setPledgeChecked(false);
      setPrintQuoteChecked(false);
    }
  }, [showDeferredModal]);

  const handleApplyDiscount = async () => {
    if (!discountCodeInput.trim()) return;
    setValidatingDiscount(true);
    try {
      const result = await validateDiscountCode(discountCodeInput.trim());
      if (result.valid) {
        setAppliedDiscount({ valid: true, percentage: result.percentage, code: discountCodeInput.trim() });
        setToast({ message: `تم تطبيق الخصم بنجاح (${result.percentage}%)`, type: "success" });
      } else {
        setAppliedDiscount({ valid: false, percentage: 0, code: "" });
        setToast({ message: result.message, type: "error" });
      }
    } catch {
      setToast({ message: "فشل التحقق من كود الخصم", type: "error" });
    } finally {
      setValidatingDiscount(false);
      setTimeout(() => setToast(null), 3000);
    }
  };

  /**
   * Handle service purchase
   *
   * Flow:
   * 1. Check if user is logged in
   * 2. Generate unique order ID
   * 3. Create order in Firestore FIRST (critical for post-payment flow)
   * 4. Call backend to create PayTabs payment
   * 5. Redirect to PayTabs hosted payment page
   */
  const handlePurchase = async () => {
    // Check if user is logged in
    if (!user) {
      navigate("/auth/signin");
      return;
    }

    // Prevent double-clicks
    if (loadingPurchase) return;

    // Check verification status
    if (!userData?.emailVerified) {
      setToast({
        message:
          "عذراً، يجب تفعيل البريد الإلكتروني أولاً من صفحة الملف الشخصي لتتمكن من شراء الخدمات",
        type: "error",
      });
      return;
    }

    if (userData?.verificationStatus !== "approved") {
      setToast({
        message:
          "عذراً، يجب إكمال الملف الشخصي و توثيق الهوية قبل شراء الخدمات",
        type: "error",
      });
      return;
    }

    setLoadingPurchase(true);

    try {
      // Generate unique order ID
      const orderId = `ORDER_${Date.now()}_${Math.floor(
        Math.random() * 10000,
      )}`;

      // Save orderId to localStorage for retrieval on success page
      localStorage.setItem("lastOrderId", orderId);

      // Ensure amount is a valid number
      const baseAmount = Number(service.price);
      if (isNaN(baseAmount) || baseAmount <= 0) {
        throw new Error("سعر الخدمة غير صالح");
      }

      const orderPricing = calculateOrderPricing(
        baseAmount,
        appliedDiscount.valid ? appliedDiscount.percentage : 0,
        financialSettings
      );

      const taxRate = orderPricing.taxRate;
      const taxAmount = orderPricing.taxAmount;
      const totalAmount = orderPricing.totalAmount;
      const dAmount = orderPricing.discountAmount;

      // Prepare order data with ALL required fields
      const orderData = {
        orderId,
        serviceId: service.id,
        serviceTitle: service.title,
        buyerId: user.uid,
        sellerId: service.userId,
        amount: baseAmount, // Keep original amount for seller
        totalAmount: totalAmount, // Total amount with tax for buyer
        taxAmount: taxAmount, // Tax amount
        taxRate: taxRate, // Tax rate
        platformProfit: orderPricing.platformProfit,
        platformProfitPercentage: orderPricing.platformProfitPercentage,
        vatPercentage: orderPricing.vatPercentage,
        description: `شراء خدمة: ${service.title}`,
        ...(appliedDiscount.valid && { 
            discountCode: appliedDiscount.code, 
            discountPercentage: appliedDiscount.percentage,
            discountAmount: dAmount
        })
      };

      console.log("Initiating payment with data:", orderData);

      // Admin bypass logic
      const isAdminHelp =
        service?.username === 'admin_help' ||
        service?.username === '@admin_help' ||
        userData?.username === 'admin_help' ||
        userData?.username === '@admin_help';

      if (isAdminHelp) {
        console.log("Bypassing payment gateway for admin_help account");
        await paymentService.createOrderInFirestore(orderData);
        setToast({ message: "تمت عملية الشراء بنجاح (حساب إداري)!", type: "success" });
        navigate(`/payment-success?orderId=${orderId}`);
        return;
      }

      // Initialize PayTabs payment
      const paymentResponse = await paymentService.initiatePayment(orderData);
      
      console.log("Payment response received:", paymentResponse);

      if (paymentResponse && paymentResponse.redirect_url) {
        // Redirect to PayTabs payment page
        window.location.href = paymentResponse.redirect_url;
      } else {
        throw new Error("لم يتم استلام رابط الدفع من بوابة الدفع");
      }
    } catch (error) {
      console.error("Payment initiation failed:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء بدء عملية الدفع. يرجى المحاولة مرة أخرى.";
      setToast({ message: errorMessage, type: "error" });
    } finally {
      setLoadingPurchase(false);
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleWalletPurchase = async () => {
    if (!user) {
      navigate("/auth/signin");
      return;
    }

    if (loadingPurchase) return;

    const walletBalance = userData?.walletBalance || 0;
    const baseAmount = Number(service.price);
    const orderPricing = calculateOrderPricing(
      baseAmount,
      appliedDiscount.valid ? appliedDiscount.percentage : 0,
      financialSettings
    );

    const taxRate = orderPricing.taxRate;
    const taxAmount = orderPricing.taxAmount;
    const totalAmount = orderPricing.totalAmount;
    const dAmount = orderPricing.discountAmount;

    // Admin bypass logic
    const isAdminHelp =
      service?.username === 'admin_help' ||
      service?.username === '@admin_help' ||
      userData?.username === 'admin_help' ||
      userData?.username === '@admin_help';

    if (!isAdminHelp && walletBalance < totalAmount) {
      setToast({
        message: `عذراً، رصيدك غير كافٍ. المطلوب ${totalAmount.toFixed(2)} ريال، ورصيدك الحالي ${walletBalance.toFixed(2)} ريال`,
        type: "error",
      });
      setShowWalletModal(false);
      return;
    }

    setLoadingPurchase(true);
    setShowWalletModal(false);

    try {
      const orderId = `ORDER_W_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      localStorage.setItem("lastOrderId", orderId);

      const orderData = {
        orderId,
        serviceId: service.id,
        serviceTitle: service.title,
        buyerId: user.uid,
        sellerId: service.userId,
        amount: baseAmount,
        totalAmount: totalAmount,
        taxAmount: taxAmount,
        taxRate: taxRate,
        platformProfit: orderPricing.platformProfit,
        platformProfitPercentage: orderPricing.platformProfitPercentage,
        vatPercentage: orderPricing.vatPercentage,
        description: `شراء خدمة: ${service.title} (عن طريق المحفظة)`,
        type: "purchase",
        ...(appliedDiscount.valid && { 
            discountCode: appliedDiscount.code, 
            discountPercentage: appliedDiscount.percentage,
            discountAmount: dAmount
        })
      };

      if (isAdminHelp) {
        console.log("Bypassing wallet deduction for admin_help account");
        await paymentService.createOrderInFirestore(orderData);
        setToast({ message: "تمت عملية الشراء بنجاح (حساب إداري)!", type: "success" });
        navigate(`/payment-success?orderId=${orderId}`);
        return;
      }

      const result = await purchaseServiceWithWallet(orderData);

      if (result.success) {
        setToast({ message: "تمت عملية الشراء بنجاح!", type: "success" });
        // After success, navigate to payment success page to handle chat creation
        navigate(`/payment-success?orderId=${orderId}`);
      }
    } catch (error) {
      console.error("Wallet purchase error:", error);
      setToast({
        message: error.message || "فشل إتمام عملية الشراء من المحفظة",
        type: "error",
      });
    } finally {
      setLoadingPurchase(false);
      setTimeout(() => setToast(null), 5000);
    }
  };

  const handleDeferredPurchase = async () => {
    if (!user) {
      navigate("/auth/signin");
      return;
    }

    if (loadingPurchase) return;

    // Check verification status
    if (!userData?.emailVerified) {
      setToast({
        message:
          "عذراً، يجب تفعيل البريد الإلكتروني أولاً من صفحة الملف الشخصي",
        type: "error",
      });
      setShowDeferredModal(false);
      return;
    }

    if (userData?.verificationStatus !== "approved") {
      setToast({
        message:
          "عذراً، يجب إكمال الملف الشخصي و توثيق الهوية قبل شراء الخدمات",
        type: "error",
      });
      setShowDeferredModal(false);
      return;
    }

    setLoadingPurchase(true);
    setShowDeferredModal(false);

    try {
      const orderId = `ORDER_D_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      localStorage.setItem("lastOrderId", orderId);

      const baseAmount = Number(service.price);
      if (isNaN(baseAmount) || baseAmount <= 0) {
        throw new Error("سعر الخدمة غير صالح");
      }

      const orderData = {
        orderId,
        serviceId: service.id,
        serviceTitle: service.title,
        buyerId: user.uid,
        sellerId: service.userId,
        amount: deferredBasePrice,
        totalAmount: 0, // No upfront payment
        taxAmount: 0,
        taxRate: 0,
        expectedTotal: deferredTotal,
        description: `شراء خدمة: ${service.title} (الدفع بعد الإنجاز)`,
        type: "deferred_payment",
        ...(appliedDiscount.valid && { 
            discountCode: appliedDiscount.code, 
            discountPercentage: appliedDiscount.percentage,
            discountAmount: discountAmount
        })
      };

      const result = await purchaseServiceDeferred(orderData);

      if (result.success) {
        setToast({ message: "تم بدء الطلب بنجاح! سيتم الدفع بعد استلام الخدمة.", type: "success" });
        navigate(`/payment-success?orderId=${orderId}`);
      }
    } catch (error) {
      console.error("Deferred purchase error:", error);
      setToast({
        message: error.message || "فشل إتمام عملية الشراء",
        type: "error",
      });
    } finally {
      setLoadingPurchase(false);
      setTimeout(() => setToast(null), 5000);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const ownerUsername = service.username;
      await deleteService(service.id);
      setToast({ message: "تم حذف الخدمة بنجاح.", type: "success" });
      setTimeout(() => {
        navigate(`/user/${ownerUsername}?tab=services`);
      }, 1500);
    } catch (error) {
      console.error("Delete error:", error);
      setToast({ message: "فشل حذف الخدمة. حاول مرة أخرى.", type: "error" });
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-6">
        {/* Price Tag */}
        <div className="text-center mb-6 flex flex-col items-center">
          <p className="text-gray-500 text-sm mb-2">سعر الخدمة</p>
          {isTextPrice ? (
            displayBasePrice === "تطوع" ? (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-base font-bold bg-blue-50 text-blue-600 border border-blue-200">
                🤝 (تطوع) مجانية
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-base font-bold bg-amber-50 text-amber-600 border border-amber-200">
                💬 التواصل أولاً
              </span>
            )
          ) : (
            <h2 className="text-3xl font-bold text-gray-900">
              {typeof displayBasePrice === "number" ? displayBasePrice.toFixed(2) : displayBasePrice} ريال
            </h2>
          )}
          {/* Tax Information (Visible to buyers only) */}
          {!isTextPrice && !isOwner && (
            <div className="mt-3 p-3 bg-main-soft/60 rounded-lg w-full border border-main/10">
              <p className="text-xs text-main mb-1 font-medium">
                ضريبة القيمة المضافة ({financialSettings?.vatPercentage ?? 15}%)
              </p>
              <p className="text-sm font-bold text-main-muted">
                {typeof displayTax === "number" ? displayTax.toFixed(2) : displayTax} ريال
              </p>
              <div className="mt-2 pt-2 border-t border-main/15">
                <p className="text-xs text-gray-500 mb-1">الإجمالي</p>
                <p className="text-lg font-bold text-gray-900">
                  {typeof displayTotal === "number" ? displayTotal.toFixed(2) : displayTotal} ريال
                </p>
              </div>
            </div>
          )}

          {/* Discount Code Box */}
          {!isTextPrice && !isOwner && (
            <div className="mt-4 w-full">
                <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder="أدخل كود الخصم (إن وجد)"
                        value={discountCodeInput}
                        onChange={(e) => setDiscountCodeInput(e.target.value)}
                        className="flex-1 px-3 py-2 text-sm rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                        disabled={appliedDiscount.valid || validatingDiscount}
                    />
                    {appliedDiscount.valid ? (
                        <button
                            onClick={() => {
                                setAppliedDiscount({ valid: false, percentage: 0, code: "" });
                                setDiscountCodeInput("");
                            }}
                            className="px-4 py-2 bg-red-50 text-red-600 text-sm font-bold rounded-lg hover:bg-red-100 transition-colors whitespace-nowrap"
                        >
                            إلغاء الخصم
                        </button>
                    ) : (
                        <button
                            onClick={handleApplyDiscount}
                            disabled={!discountCodeInput.trim() || validatingDiscount}
                            className="px-4 py-2 bg-gray-900 text-white text-sm font-bold rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                            {validatingDiscount ? "جاري..." : "تطبيق"}
                        </button>
                    )}
                </div>
                {appliedDiscount.valid && (
                    <p className="mt-2 text-xs text-green-600 font-bold flex items-center gap-1">
                        ✓ تم خصم {typeof discountAmount === "number" ? (discountAmount * (1 + (financialSettings?.vatPercentage ?? 15) / 100)).toFixed(2) : discountAmount} ريال
                    </p>
                )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          {/* Purchase Button */}
          {!isOwner && (
            <div className="flex flex-col gap-2">
              {isTextPrice ? (
                <ContactSellerButton
                  sellerId={service?.userId}
                  className="w-full py-3 px-4 bg-main hover:bg-main-muted text-white font-bold rounded-xl shadow-md shadow-main/20 transition-colors flex items-center justify-center gap-2"
                >
                  التواصل مع البائع
                </ContactSellerButton>
              ) : (
                <>
                  <button
                    onClick={handlePurchase}
                    disabled={loadingPurchase}
                    className="w-full py-3 px-4 bg-main hover:bg-main-muted text-white font-bold rounded-xl shadow-md shadow-main/20 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loadingPurchase ? (
                      <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <ShoppingCart />
                    )}
                    {loadingPurchase ? "جاري المعالجة..." : "شراء بواسطة البطاقة"}
                  </button>

                  <button
                    onClick={() => setShowDeferredModal(true)}
                    disabled={loadingPurchase}
                    className="w-full py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    <Schedule />
                    الدفع بعد الإنجاز (للجمعيات)
                  </button>
                </>
              )}
            </div>
          )}

          {/* Owner Actions */}
          {isOwner && (
            <div className="pt-4 mt-4 border-t border-gray-100 grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate(`/service/edit/${service.id}`)}
                className="py-2 px-3 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg font-medium transition-colors flex items-center justify-center gap-1"
              >
                <Edit fontSize="small" /> تعديل
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="py-2 px-3 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-medium transition-colors flex items-center justify-center gap-1"
              >
                <Delete fontSize="small" /> حذف
              </button>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-100 px-6 py-3 rounded-lg shadow-xl flex items-center gap-3 ${toast.type === "error"
              ? "bg-red-600 text-white"
              : "bg-gray-900 text-white"
            }`}
        >
          {toast.type === "success" ? (
            <Favorite className="text-red-400" />
          ) : (
            <Warning className="text-yellow-400" />
          )}
          {toast.message}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Warning className="text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-center text-gray-900 mb-2">
              حذف الخدمة؟
            </h3>
            <p className="text-gray-500 text-center mb-6">
              هل أنت متأكد من حذف هذه الخدمة؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-2.5 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors disabled:opacity-70"
              >
                {deleting ? "جاري الحذف..." : "نعم، حذف"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Wallet Purchase Modal */}
      {showWalletModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AccountBalanceWallet className="text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-center text-gray-900 mb-2">
              تأكيد الشراء من المحفظة
            </h3>
            <p className="text-gray-500 text-center mb-6">
              سيتم خصم مبلغ{" "}
              <span className="font-bold text-gray-900">
                {typeof displayTotal === "number" ? displayTotal.toFixed(2) : displayTotal} ريال
              </span>{" "}
              (شاملاً الضريبة) من رصيد محفظتك.
            </p>

            <div className="bg-gray-50 p-4 rounded-xl mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-500">رصيدك الحالي:</span>
                <span className="font-bold text-gray-900">
                  {Number(userData?.walletBalance || 0).toFixed(2)} ريال
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">المبلغ المطلوب:</span>
                <span className="font-bold text-red-600">
                  -{typeof displayTotal === "number" ? displayTotal.toFixed(2) : displayTotal} ريال
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-gray-200 flex justify-between text-sm">
                <span className="text-gray-700 font-bold">
                  الرصيد المتبقي:
                </span>
                <span className="font-bold text-green-600">
                  {Number((userData?.walletBalance || 0) - displayTotal).toFixed(2)} ريال
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowWalletModal(false)}
                className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handleWalletPurchase}
                className="flex-1 py-2.5 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-colors"
              >
                تأكيد الشراء
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Deferred Payment Confirmation Modal */}
      {showDeferredModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Schedule className="text-amber-600" />
            </div>
            <h3 className="text-xl font-bold text-center text-gray-900 mb-2">
              الدفع بعد الإنجاز (للجمعيات)
            </h3>
            <p className="text-gray-500 text-center mb-4 text-sm leading-relaxed">
              سيبدأ الطلب فوراً بدون دفع مسبق.
              <br />
              بعد استلام الخدمة وتقييمها، سيُطلب منك سداد المبلغ.
            </p>

            <div className="bg-amber-50 p-4 rounded-xl mb-4 border border-amber-200">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">سعر الخدمة:</span>
                <span className="font-bold text-gray-900">
                  {typeof deferredBasePrice === "number" ? deferredBasePrice.toFixed(2) : deferredBasePrice} ريال
                </span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">الضريبة ({financialSettings.vatPercentage}%):</span>
                <span className="font-bold text-gray-900">
                  {typeof deferredTax === "number" ? deferredTax.toFixed(2) : deferredTax} ريال
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-amber-200 flex justify-between text-sm">
                <span className="text-gray-700 font-bold">الإجمالي:</span>
                <span className="font-bold text-amber-800 text-lg">
                  {typeof deferredTotal === "number" ? deferredTotal.toFixed(2) : deferredTotal} ريال
                </span>
              </div>
            </div>

            <div className="bg-blue-50 p-3 rounded-lg mb-4 border border-blue-200 flex items-start gap-2.5 transition-colors duration-200 hover:bg-blue-100/50">
              <input
                type="checkbox"
                id="deferred-pledge"
                checked={pledgeChecked}
                onChange={(e) => setPledgeChecked(e.target.checked)}
                className="mt-0.5 h-4.5 w-4.5 text-blue-700 border-blue-300 rounded focus:ring-blue-500 cursor-pointer accent-blue-700"
              />
              <label htmlFor="deferred-pledge" className="text-xs text-blue-900 leading-relaxed cursor-pointer select-none font-bold">
                ⚠️ أتعهد بسداد قيمة الخدمة خلال 24 ساعة من الإنجاز
              </label>
            </div>

            <div className="bg-gray-50 p-3 rounded-lg mb-4 border border-gray-200 flex items-start gap-2.5 transition-colors duration-200 hover:bg-gray-100/50">
              <input
                type="checkbox"
                id="print-quote"
                checked={printQuoteChecked}
                onChange={(e) => setPrintQuoteChecked(e.target.checked)}
                className="mt-0.5 h-4.5 w-4.5 text-blue-700 border-gray-300 rounded focus:ring-blue-500 cursor-pointer accent-blue-700"
              />
              <label htmlFor="print-quote" className="text-xs text-gray-700 leading-relaxed cursor-pointer select-none font-bold">
                تم طباعة الصفحة السابقة كعرض سعر
              </label>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowDeferredModal(false)}
                className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handleDeferredPurchase}
                disabled={loadingPurchase || !pledgeChecked || !printQuoteChecked}
                className="flex-1 py-2.5 bg-amber-600 text-white font-bold rounded-xl hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {loadingPurchase ? "جاري المعالجة..." : "تأكيد الطلب"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ServiceActions;
