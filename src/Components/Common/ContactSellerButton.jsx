import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { toast } from "react-toastify";
import { trackContactSeller } from "../../utils/analytics";

const ContactSellerButton = ({ sellerId, className, children }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleContactSeller = async () => {
    if (!user) {
      toast.error("يجب تسجيل الدخول للتواصل مع البائع");
      navigate("/auth/signin");
      return;
    }

    if (user.uid === sellerId) {
      toast.error("لا يمكنك مراسلة نفسك");
      return;
    }

    try {
      const { chatService } = await import("../../services/chatService");
      const chatId = chatService.getChatId(user.uid, sellerId);
      
      // Track GA4 contact_seller Key Event
      trackContactSeller({ sellerId, source: "service_page" });

      navigate(`/chat/${chatId}`);
    } catch (error) {
      console.error("Error opening chat:", error);
      toast.error("حدث خطأ أثناء فتح المحادثة");
    }
  };

  return (
    <button onClick={handleContactSeller} className={className}>
      {children || "التواصل مع البائع"}
    </button>
  );
};

export default ContactSellerButton;
