import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  getServiceById,
  updateServiceData,
} from "../../services/firebaseService";
import ServiceForm from "../../Components/ServiceForm/ServiceForm";
import { Warning, CheckCircle, Close } from "@mui/icons-material";

const EditService = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();

  const [serviceData, setServiceData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  // --- Load Data & Validate Ownership ---
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate("/auth/signin");
      return;
    }

    const loadService = async () => {
      try {
        setLoading(true);
        const data = await getServiceById(id);

        if (!data) {
          setToast({ message: "الخدمة غير موجودة", type: "error" });
          setTimeout(() => navigate("/"), 2000);
          return;
        }

        // Ownership Check
        if (data.userId !== user.uid) {
          setToast({
            message: "غير مسموح لك بتعديل هذه الخدمة",
            type: "error",
          });
          setTimeout(() => navigate(`/service/${id}`), 2000);
          return;
        }

        setServiceData(data);
      } catch (err) {
        console.error("Error loading service:", err);
        setError("حدث خطأ أثناء تحميل البيانات");
      } finally {
        setLoading(false);
      }
    };

    loadService();
  }, [id, user, authLoading, navigate]);

  const handleUpdateService = async (updatedData) => {
    try {
      await updateServiceData(id, updatedData);
      setToast({ message: "تم تحديث الخدمة بنجاح", type: "success" });
      setTimeout(() => navigate(`/service/${id}`), 1500);
    } catch (err) {
      console.error("Error updating service:", err);
      throw err;
    }
  };

  if (loading) {
    return (
      <div
        className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8"
        dir="rtl"
      >
        <div className="max-w-4xl mx-auto space-y-8 animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded-xl"></div>
          <div className="h-40 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-red-600 font-bold">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <ServiceForm
        mode="edit"
        initialData={serviceData}
        onSubmit={handleUpdateService}
      />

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
            className="text-white/80 hover:text-white"
          >
            <Close fontSize="small" />
          </button>
        </div>
      )}
    </div>
  );
};

export default EditService;
