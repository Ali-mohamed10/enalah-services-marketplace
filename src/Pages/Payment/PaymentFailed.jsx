import { useNavigate } from "react-router-dom";
import { ErrorOutline } from "@mui/icons-material";

const PaymentFailed = () => {
  const navigate = useNavigate();

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-gray-50 px-4"
      dir="rtl"
    >
      <div
        className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center animate-modal-in"
      >
        <div
          className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-fade-in"
        >
          <ErrorOutline className="text-red-600 text-5xl" />
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          فشلت عملية الدفع
        </h1>
        <p className="text-gray-600 mb-8">
          عذراً، لم نتمكن من إتمام عملية الدفع. يرجى المحاولة مرة أخرى أو
          استخدام وسيلة دفع مختلفة.
        </p>

        <div className="flex gap-3">
          <button
            onClick={() => navigate("/")}
            className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
          >
            الرئيسية
          </button>
          <button
            onClick={() => navigate(-1)}
            className="flex-1 py-3 bg-main text-white rounded-xl font-bold hover:bg-main-muted transition-colors shadow-md shadow-main/20"
          >
            المحاولة مرة أخرى
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentFailed;
