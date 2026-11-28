import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  fetchOrder,
  getChatById,
  subscribeToMessages,
  getUserPublicData,
} from "../../services/firebaseService";
import { isAdmin } from "../../utils/adminUtils";
import Loader from "../../Components/Loader";
import { ArrowBack, Lock } from "@mui/icons-material";
import { toast } from "react-toastify";
import MessageAttachment from "../../Components/Chat/MessageAttachment";
import { getDisplayOrderNumber } from "../../utils/getDisplayOrderNumber";
import { formatTime } from "../../utils/dateUtils";

/**
 * Admin Order Chat Page
 * Read-only chat view for admins to review order conversations
 */
const AdminOrderChatPage = () => {
  const { orderId } = useParams();
  const { userData, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [order, setOrder] = useState(null);
  const [chat, setChat] = useState(null);
  const [buyer, setBuyer] = useState(null);
  const [seller, setSeller] = useState(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  // Check admin access
  useEffect(() => {
    if (!authLoading) {
      if (!userData || !isAdmin(userData)) {
        navigate("/");
        return;
      }
    }
  }, [userData, authLoading, navigate]);

  // Fetch order and chat data
  useEffect(() => {
    if (!isAdmin(userData) || !orderId) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        const orderData = await fetchOrder(orderId);
        if (!orderData) {
          toast.error("الطلب غير موجود");
          navigate("/admin/notifications");
          return;
        }

        setOrder(orderData);

        // Fetch buyer and seller info
        if (orderData.buyerId) {
          const buyerData = await getUserPublicData(orderData.buyerId);
          setBuyer(buyerData);
        }
        if (orderData.sellerId) {
          const sellerData = await getUserPublicData(orderData.sellerId);
          setSeller(sellerData);
        }

        // Fetch chat if exists
        if (orderData.chatId) {
          const chatData = await getChatById(orderData.chatId);
          setChat(chatData);
        }

        setLoading(false);
      } catch (error) {
        console.error("Error fetching order data:", error);
        setLoading(false);
      }
    };

    fetchData();
  }, [orderId, userData, navigate]);

  // Subscribe to messages
  useEffect(() => {
    if (!chat?.id) return;

    const unsubscribe = subscribeToMessages(chat.id, (msgs) => {
      setMessages(msgs);
      // Auto scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    });

    return () => unsubscribe();
  }, [chat?.id]);

  const renderSystemMessage = (msg) => {
    return (
      <div key={msg.id} className="flex justify-center my-4">
        <div className="bg-gray-100 text-gray-600 px-4 py-2 rounded-full text-sm">
          {msg.text}
        </div>
      </div>
    );
  };

  if (authLoading || loading) {
    return <Loader />;
  }

  if (!isAdmin(userData)) {
    return null;
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">الطلب غير موجود</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowBack />
              العودة
            </button>
            <div className="flex items-center gap-2">
              <Lock className="text-gray-400" fontSize="small" />
              <span className="text-sm text-gray-500">وضع القراءة فقط</span>
            </div>
          </div>

          <div className="mt-4">
            <h1 className="text-xl font-bold text-gray-900">
              محادثة الطلب #{getDisplayOrderNumber(order || orderId)}
            </h1>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
              <span>المشتري: {buyer?.fullName || "غير متاح"}</span>
              <span>•</span>
              <span>البائع: {seller?.fullName || "غير متاح"}</span>
              <span>•</span>
              <span className="font-bold text-green-600">
                {order.amount} ريال
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div
        ref={messagesContainerRef}
        className="max-w-4xl mx-auto px-4 py-6 h-[calc(100vh-200px)] overflow-y-auto"
      >
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            لا توجد رسائل في هذه المحادثة
          </div>
        ) : (
          messages.map((msg) => {
            // System messages
            if (msg.senderId === "system" || msg.type === "system") {
              return renderSystemMessage(msg);
            }

            // Determine if message is from buyer or seller
            const isBuyerMessage = msg.senderId === order.buyerId;
            const sender = isBuyerMessage ? buyer : seller;

            return (
              <div
                key={msg.id}
                className={`flex ${
                  isBuyerMessage ? "justify-end" : "justify-start"
                } mb-4 animate-fade-up`}
              >
                <div
                  className={`px-4 py-2 rounded-2xl max-w-[300px] shadow-sm ${
                    isBuyerMessage
                      ? "bg-main text-white rounded-bl-none"
                      : "bg-white text-gray-800 border border-gray-100 rounded-br-none"
                  }`}
                >
                  {/* Sender Name */}
                  <p
                    className={`text-xs mb-1 ${
                      isBuyerMessage ? "text-main-soft" : "text-gray-500"
                    }`}
                  >
                    {sender?.fullName || "مستخدم"}
                  </p>

                  {/* Media Content */}
                  <MessageAttachment msg={msg} chatId={chat?.id} />

                  {/* Text Content */}
                  {msg.text && (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </p>
                  )}

                  {/* Timestamp */}
                  <span
                    className={`text-[10px] block mt-1 ${
                      isBuyerMessage ? "text-blue-100" : "text-gray-400"
                    }`}
                  >
                    {formatTime(msg.createdAt, "الآن")}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Read-only Notice */}
      <div className="bg-yellow-50 border-t border-yellow-200 p-4">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm text-yellow-800">
            <Lock fontSize="small" className="inline mr-1" />
            هذا العرض للقراءة فقط. لا يمكنك إرسال رسائل في هذه المحادثة.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminOrderChatPage;
