import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Star } from "@mui/icons-material";
import { submitReview, sendDeferredPaymentNotification } from "../../services/firebaseService";
import { toast } from "react-toastify";

/**
 * Mandatory Rating Modal Component
 * Shows after order completion - cannot be closed until rating is submitted
 */
const RatingModal = ({ order, onSubmitted }) => {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Prevent page navigation/refresh when modal is open
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "يجب إكمال التقييم قبل مغادرة الصفحة";
      return "يجب إكمال التقييم قبل مغادرة الصفحة";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  // Prevent browser back button
  useEffect(() => {
    const handlePopState = () => {
      if (rating === 0) {
        window.history.pushState(null, "", window.location.href);
        toast.warning("يجب إكمال التقييم قبل المغادرة");
      }
    };

    window.history.pushState(null, "", window.location.href);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [rating]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (rating === 0) {
      toast.error("يرجى اختيار تقييم من 1 إلى 5 نجوم");
      return;
    }

    if (!order?.sellerId || !order?.buyerId) {
      toast.error("بيانات الطلب غير مكتملة");
      return;
    }

    setLoading(true);
    try {
      await submitReview({
        sellerId: order.sellerId,
        buyerId: order.buyerId,
        orderId: order.id,
        rating,
        comment: comment.trim(),
      });

      toast.success("شكراً لك! تم إرسال تقييمك بنجاح");

      // Check if this is a deferred payment order — send payment notification
      if (order.paymentType === "deferred_payment" || order.type === "deferred_payment") {
        try {
          await sendDeferredPaymentNotification(order);
          toast.info("تم إرسال طلب السداد. يرجى إتمام الدفع.");
        } catch (notifError) {
          console.error("Error sending deferred payment notification:", notifError);
        }
      }

      if (onSubmitted) {
        onSubmitted();
      }

      // Redirect based on order type
      setTimeout(() => {
        if (order.paymentType === "deferred_payment" || order.type === "deferred_payment") {
          navigate(`/deferred-payment/${order.id}`);
        } else {
          navigate("/orders");
        }
      }, 1000);
    } catch (error) {
      console.error("Error submitting review:", error);
      toast.error(error.message || "حدث خطأ أثناء إرسال التقييم");
      setLoading(false);
    }
  };

  if (!order) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-[9999] px-4 animate-fade-in"
      onClick={(e) => {
        // Prevent closing - mandatory modal
        e.stopPropagation();
        if (rating === 0) {
          toast.warning("يجب اختيار تقييم قبل الإغلاق");
        }
      }}
      style={{ pointerEvents: "auto" }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl animate-modal-in"
        dir="rtl"
      >
        {/* Header - No close button */}
        <div className="mb-4">
          <h2 className="text-2xl font-bold text-gray-900 text-center">
            قيّم تجربتك مع البائع
          </h2>
          <p className="text-sm text-gray-500 text-center mt-2">
            يجب إكمال التقييم للمتابعة
          </p>
        </div>

        <p className="text-gray-600 mb-6">كيف كانت تجربتك مع هذه الخدمة؟</p>

        <form onSubmit={handleSubmit}>
          {/* Star Rating */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              التقييم <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2 justify-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="focus:outline-none transition-transform hover:scale-110"
                >
                  <Star
                    className={`text-4xl ${
                      star <= (hoveredRating || rating)
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-center text-sm text-gray-500 mt-2">
                {rating === 5 && "ممتاز! ⭐⭐⭐⭐⭐"}
                {rating === 4 && "جيد جداً ⭐⭐⭐⭐"}
                {rating === 3 && "جيد ⭐⭐⭐"}
                {rating === 2 && "مقبول ⭐⭐"}
                {rating === 1 && "ضعيف ⭐"}
              </p>
            )}
          </div>

          {/* Comment */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              تعليق (اختياري)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="شاركنا بتجربتك مع هذه الخدمة..."
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              dir="rtl"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || rating === 0}
            className="w-full py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
          >
            {loading ? (
              <>
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                جاري الإرسال...
              </>
            ) : (
              <>
                <Star className="fill-white" />
                إرسال التقييم
              </>
            )}
          </button>
        </form>

        {rating === 0 && (
          <p className="text-xs text-gray-400 text-center mt-4">
            ⚠️ يجب اختيار تقييم قبل الإغلاق
          </p>
        )}
      </div>
    </div>
  );
};

export default RatingModal;
