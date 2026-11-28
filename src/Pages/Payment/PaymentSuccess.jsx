import React, { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  CheckCircle,
  Chat,
  Error as ErrorIcon,
  Refresh,
  AccountBalanceWallet,
} from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import {
  fetchOrder,
  createOrderChat,
  getUserPublicData,
  getServiceById,
  rechargeWallet,
} from "../../services/firebaseService";
import { getDisplayOrderNumber } from "../../utils/getDisplayOrderNumber";
import { trackPurchase, trackAddToWallet } from "../../utils/analytics";

/**
 * PaymentSuccess Page
 * Handles post-payment flow:
 * 1. Fetches order from Firestore
 * 2. If it's a service order:
 *    a. Creates chat room for buyer-seller communication
 *    b. Sends system message confirming payment
 *    c. Updates order status to "in_progress"
 *    d. Redirects user to chat page
 * 3. If it's a wallet recharge:
 *    a. Updates user balance
 *    b. Records transaction
 *    c. Redirects to wallet page
 */
const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isLoading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orderId, setOrderId] = useState(null);
  const [orderData, setOrderData] = useState(null);
  const [chatId, setChatId] = useState(null);
  const [step, setStep] = useState(0); // 0: fetching, 1: processing, 2: done
  const [sellerInfo, setSellerInfo] = useState(null);
  const [serviceInfo, setServiceInfo] = useState(null);
  const [isRecharge, setIsRecharge] = useState(false);
  const trackedOrderIdRef = useRef(null);

  /**
   * Process the order after payment success
   */
  const processOrder = useCallback(
    async (id) => {
      try {
        setStep(0);
        setError(null);

        // Step 1: Fetch order from Firestore
        const order = await fetchOrder(id);

        if (!order) {
          throw new Error("لم يتم العثور على الطلب. يرجى التواصل مع الدعم.");
        }

        setOrderData(order);
        setOrderId(id);

        // Check if it's a wallet recharge
        const isRechargeOrder =
          order.description === "شحن محفظة" ||
          order.type === "wallet_recharge" ||
          id.startsWith("RECHARGE-");
        setIsRecharge(isRechargeOrder);

        if (isRechargeOrder) {
          setStep(1);
          // Handle wallet recharge
          if (order.status !== "completed") {
            await rechargeWallet(order.buyerId, id, order.amount);
          }
          setStep(2);
          setLoading(false);

          // Track GA4 add_to_wallet Key Event (once per orderId)
          if (trackedOrderIdRef.current !== id) {
            trackedOrderIdRef.current = id;
            trackAddToWallet({
              amount: order.amount,
              orderId: id,
              method: "paytabs",
            });
          }

          // Auto redirect to wallet after 3 seconds
          setTimeout(() => {
            navigate("/wallet");
          }, 3000);
          return;
        }

        // --- Service Order Flow ---

        // Fetch seller info
        if (order.sellerId) {
          try {
            const seller = await getUserPublicData(order.sellerId);
            setSellerInfo(seller);
          } catch (e) {
            console.warn("Could not fetch seller info:", e);
          }
        }

        // Fetch service info
        if (order.serviceId) {
          try {
            const service = await getServiceById(order.serviceId);
            setServiceInfo(service);
          } catch (e) {
            console.warn("Could not fetch service info:", e);
          }
        }

        // Check if chat already exists
        if (order.chatId && order.status === "in_progress") {
          setChatId(order.chatId);
          setStep(2);
          setLoading(false);

          // Track GA4 purchase Key Event (once per orderId)
          if (trackedOrderIdRef.current !== id) {
            trackedOrderIdRef.current = id;
            trackPurchase({
              orderId: id,
              value: order.totalAmount || order.amount,
              currency: "SAR",
              serviceId: order.serviceId,
              serviceTitle: order.serviceTitle,
              sellerId: order.sellerId,
            });
          }

          return;
        }

        // Step 2: Create chat room
        setStep(1);
        const newChatId = await createOrderChat(order);
        setChatId(newChatId);

        // Step 3: Update order status (already done in createOrderChat)
        setStep(2);
        setLoading(false);

        // Track GA4 purchase Key Event (once per orderId)
        if (trackedOrderIdRef.current !== id) {
          trackedOrderIdRef.current = id;
          trackPurchase({
            orderId: id,
            value: order.totalAmount || order.amount,
            currency: "SAR",
            serviceId: order.serviceId,
            serviceTitle: order.serviceTitle,
            sellerId: order.sellerId,
          });
        }

        // Auto redirect after 3 seconds
        setTimeout(() => {
          navigate(`/chat/${newChatId}`);
        }, 3000);
      } catch (err) {
        console.error("Error processing order:", err);
        setError(err.message || "حدث خطأ أثناء معالجة الطلب");
        setLoading(false);
      }
    },
    [navigate],
  );

  useEffect(() => {
    // Wait for auth to load
    if (authLoading) return;

    // Get orderId from URL or localStorage
    const id =
      searchParams.get("orderId") || localStorage.getItem("lastOrderId");

    if (!id) {
      setError("لم يتم العثور على رقم الطلب");
      setLoading(false);
      return;
    }

    setOrderId(id);
    localStorage.removeItem("lastOrderId"); // Clean up

    // Process the order
    processOrder(id);
  }, [searchParams, authLoading, processOrder]);

  /**
   * Retry processing
   */
  const handleRetry = () => {
    if (orderId) {
      setLoading(true);
      processOrder(orderId);
    }
  };

  /**
   * Navigate to chat
   */
  const handleGoToChat = () => {
    if (chatId) {
      navigate(`/chat/${chatId}`);
    }
  };

  // Loading state with steps
  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-linear-to-br from-green-50 to-blue-50 px-4"
        dir="rtl"
      >
        <div
          className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center animate-modal-in"
        >
          {/* Loading Animation */}
          <div className="relative w-24 h-24 mx-auto mb-6">
            <div className="absolute inset-0 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <CheckCircle className="text-green-600 text-4xl" />
            </div>
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            جاري تجهيز طلبك...
          </h1>

          {/* Progress Steps */}
          <div className="space-y-3 mt-6 text-right">
            <div
              className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                step >= 0
                  ? "bg-green-50 text-green-700"
                  : "bg-gray-50 text-gray-400"
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                  step >= 0
                    ? "bg-green-600 text-white"
                    : "bg-gray-300 text-white"
                }`}
              >
                {step > 0 ? "✓" : "1"}
              </div>
              <span>جلب بيانات الطلب</span>
            </div>

            <div
              className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                step >= 1
                  ? "bg-green-50 text-green-700"
                  : "bg-gray-50 text-gray-400"
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                  step >= 1
                    ? "bg-green-600 text-white"
                    : "bg-gray-300 text-white"
                }`}
              >
                {step > 1 ? "✓" : "2"}
              </div>
              <span>إنشاء غرفة المحادثة</span>
            </div>

            <div
              className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                step >= 2
                  ? "bg-green-50 text-green-700"
                  : "bg-gray-50 text-gray-400"
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                  step >= 2
                    ? "bg-green-600 text-white"
                    : "bg-gray-300 text-white"
                }`}
              >
                {step > 2 ? "✓" : "3"}
              </div>
              <span>تفعيل الطلب</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-linear-to-br from-red-50 to-orange-50 px-4"
        dir="rtl"
      >
        <div
          className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center animate-modal-in"
        >
          <div
            className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-fade-in"
          >
            <ErrorIcon className="text-red-600 text-5xl" />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-2">حدث خطأ</h1>
          <p className="text-gray-600 mb-6">{error}</p>

          <div className="space-y-3">
            {orderId && (
              <button
                onClick={handleRetry}
                className="w-full py-3 bg-main text-white rounded-xl font-bold hover:bg-main-muted transition-colors flex items-center justify-center gap-2 shadow-md shadow-main/20"
              >
                <Refresh />
                إعادة المحاولة
              </button>
            )}
            <button
              onClick={() => navigate("/orders")}
              className="w-full py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
            >
              الذهاب لصفحة الطلبات
            </button>
          </div>

          {orderId && (
            <p className="text-xs text-gray-400 mt-4">رقم الطلب: #{getDisplayOrderNumber(orderData || orderId)}</p>
          )}
        </div>
      </div>
    );
  }

  // Success state
  return (
    <div
      className="min-h-screen flex items-center justify-center bg-linear-to-br from-green-50 to-blue-50 px-4"
      dir="rtl"
    >
      <div
        className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center animate-modal-in"
      >
        {/* Success Icon */}
        <div
          className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-fade-in"
        >
          <div>
            <CheckCircle className="text-green-600" style={{ fontSize: 56 }} />
          </div>
        </div>

        <h1
          className="text-2xl font-bold text-gray-900 mb-2 animate-fade-up"
        >
          {orderData?.paymentType === "deferred_payment" || orderData?.type === "deferred_payment"
            ? "تم بدأ الطلب بنجاح! 🎉"
            : "تم الدفع بنجاح! 🎉"}
        </h1>

        <p
          className="text-gray-600 mb-6 animate-fade-up"
        >
          {isRecharge
            ? "تم شحن محفظتك بنجاح. يمكنك الآن استخدام الرصيد في شراء الخدمات."
            : "شكراً لك. تم تأكيد طلبك وإنشاء غرفة المحادثة مع مقدم الخدمة."}
        </p>

        {/* Order Summary */}
        {orderData && (
          <div
            className="bg-gray-50 rounded-xl p-4 mb-6 text-right animate-fade-up"
          >
            <h3 className="font-bold text-gray-800 mb-3">تفاصيل المعاملة</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">
                  {isRecharge ? "العملية:" : "الخدمة:"}
                </span>
                <span className="font-medium text-gray-800">
                  {isRecharge
                    ? "شحن رصيد المحفظة"
                    : serviceInfo?.title || orderData.serviceTitle || "خدمة"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">المبلغ:</span>
                <span className="font-bold text-green-600">
                  {orderData.amount} ريال
                </span>
              </div>
              {orderData.taxAmount > 0 && (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-500">ضريبة (15%):</span>
                    <span className="font-bold text-main">
                      +{orderData.taxAmount.toFixed(2)} ريال
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200">
                    <span className="text-gray-700 font-bold">
                      الإجمالي المدفوع:
                    </span>
                    <span className="font-bold text-gray-900">
                      {(
                        orderData.totalAmount ||
                        orderData.amount + orderData.taxAmount
                      ).toFixed(2)}{" "}
                      ريال
                    </span>
                  </div>
                </>
              )}
              {!isRecharge && sellerInfo && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">مقدم الخدمة:</span>
                  <div className="flex items-center gap-2">
                    {sellerInfo.profileImageBase64 && (
                      <img
                        src={sellerInfo.profileImageBase64}
                        alt={sellerInfo.fullName}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                    )}
                    <span className="font-medium text-gray-800">
                      {sellerInfo.fullName}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CTA Button */}
        <button
          onClick={isRecharge ? () => navigate("/wallet") : handleGoToChat}
          className="w-full py-3.5 bg-main text-white rounded-xl font-bold hover:bg-main-muted transition-all transform hover:scale-[1.02] flex items-center justify-center gap-2 shadow-lg shadow-main/20 animate-fade-up"
        >
          {isRecharge ? (
            <>
              <AccountBalanceWallet />
              الذهاب إلى المحفظة
            </>
          ) : (
            <>
              <Chat />
              الذهاب للمحادثة الآن
            </>
          )}
        </button>

        <p
          className="text-xs text-gray-400 mt-4 animate-fade-in"
        >
          سيتم تحويلك تلقائياً خلال 3 ثوانٍ...
        </p>

        {orderId && (
          <p
            className="text-xs text-gray-400 mt-2 animate-fade-in"
          >
            رقم الطلب: #{getDisplayOrderNumber(orderData || orderId)}
          </p>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
