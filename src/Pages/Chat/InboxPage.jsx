import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useUnreadMessages } from "../../context/UnreadMessagesContext";
import { chatService } from "../../services/chatService";
import {
  Search,
  ChatBubbleOutline,
  ShoppingBag,
  AccountCircle,
} from "@mui/icons-material";
import Loader from "../../Components/Loader";
import OnlineStatusIndicator from "../../Components/Chat/OnlineStatusIndicator";
import { isAdmin } from "../../utils/adminUtils";
import adminBadge from "../../assets/imgs/admin-logo.webp";
import { formatRelativeTime } from "../../utils/dateUtils";

/**
 * InboxPage Component
 * FIXED: Now displays both regular chats AND order-related chats
 * - Order chats include: orderId, serviceId, amount, buyerId, sellerId
 * - Real-time updates using Firestore listeners
 * - Filters chats where user is buyer OR seller
 */
const InboxPage = () => {
  const { user } = useAuth();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const { unreadByChat } = useUnreadMessages();

  useEffect(() => {
    if (!user) return;

    // Subscribe to all chats (regular + order chats)
    // chatService.subscribeToUserChats now handles both types
    const unsubscribe = chatService.subscribeToUserChats(
      user.uid,
      (fetchedChats) => {
        // Filter: user must be buyer OR seller (already filtered by participants array)
        // Additional safety check
        const filteredChats = fetchedChats.filter((chat) => {
          if (!chat.participants) return false;
          if (!chat.participants.includes(user.uid)) return false;
          // Ignore empty chats without any messages sent
          return chat.lastMessage && chat.lastMessage.trim() !== "";
        });

        setChats(filteredChats);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [user]);

  const filteredChats = chats.filter((chat) => {
    const searchLower = searchTerm.toLowerCase();
    const otherUserName = chat.otherUser?.fullName?.toLowerCase() || "";
    const serviceTitle = chat.serviceTitle?.toLowerCase() || "";
    const lastMessage = chat.lastMessage?.toLowerCase() || "";

    return (
      otherUserName.includes(searchLower) ||
      serviceTitle.includes(searchLower) ||
      lastMessage.includes(searchLower)
    );
  });

  // Format date for display
  const formatDate = (timestamp) => {
    return formatRelativeTime(timestamp, "");
  };

  if (loading) return <Loader />;

  return (
    <div
      className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8"
      dir="rtl"
    >
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Header */}
          <div className="p-6 border-b border-gray-100">
            <h1 className="text-2xl font-bold text-gray-800 mb-4">الرسائل</h1>

            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="بحث في المحادثات..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-4 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          {/* Chat List */}
          <div className="divide-y divide-gray-50">
            {chats.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-20 h-20 bg-main-soft rounded-full flex items-center justify-center mx-auto mb-4">
                  <ChatBubbleOutline
                    className="text-main"
                    style={{ fontSize: 40 }}
                  />
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">
                  لا توجد محادثات بعد
                </h3>
                <p className="text-gray-500">
                  تصفح الخدمات وتواصل مع مقدمي الخدمات لبدء محادثة
                </p>
              </div>
            ) : filteredChats.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                لا توجد نتائج مطابقة للبحث
              </div>
            ) : (
              filteredChats.map((chat) => {
                const isOrderChat = Boolean(chat.orderId);
                const timestamp =
                  chat.lastUpdated || chat.updatedAt || chat.createdAt;

                return (
                  <Link
                    key={chat.id}
                    to={`/chat/${chat.id}`}
                    className="block hover:bg-gray-50 transition-colors"
                  >
                    <div className="p-4 flex items-center gap-4">
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        {isOrderChat ? (
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center border-2 border-white shadow-sm">
                            <ShoppingBag
                              className="text-white"
                              fontSize="small"
                            />
                          </div>
                        ) : (
                          <>
                            {chat.otherUser?.profileImageUrl || chat.otherUser?.profileImageBase64 || chat.otherUser?.profilePicture || chat.otherUser?.photoURL ? (
                              <img
                                loading="lazy"
                                src={chat.otherUser?.profileImageUrl || chat.otherUser?.profileImageBase64 || chat.otherUser?.profilePicture || chat.otherUser?.photoURL}
                                alt={chat.otherUser?.fullName || "مستخدم"}
                                className="w-12 h-12 rounded-full object-cover border border-gray-200"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                  if (e.currentTarget.nextSibling) {
                                    e.currentTarget.nextSibling.style.display = "block";
                                  }
                                }}
                              />
                            ) : null}
                            <AccountCircle
                              className="text-gray-300"
                              sx={{
                                width: 48,
                                height: 48,
                                display: chat.otherUser?.profileImageUrl || chat.otherUser?.profileImageBase64 || chat.otherUser?.profilePicture || chat.otherUser?.photoURL
                                  ? "none"
                                  : "block",
                              }}
                            />
                            <OnlineStatusIndicator
                              userId={chat.otherUser?.uid}
                              size="lg"
                            />
                          </>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <h3 className="font-bold text-gray-900 truncate flex items-center gap-1">
                              <span>
                                {isOrderChat
                                  ? chat.serviceTitle || "طلب"
                                  : chat.otherUser?.fullName || "مستخدم محذوف"}
                              </span>
                              {!isOrderChat && isAdmin(chat.otherUser) && (
                                <img
                                  src={adminBadge}
                                  alt="Admin"
                                  className="w-4 h-4 object-contain shrink-0"
                                  title="مسؤول النظام"
                                  loading="lazy"
                                />
                              )}
                            </h3>
                            {isOrderChat && (
                              <span className="px-2 py-0.5 bg-main-soft text-main text-xs font-medium rounded-full whitespace-nowrap">
                                طلب
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs text-gray-400">
                              {formatDate(timestamp)}
                            </span>
                            {/* Unread Badge */}
                            {unreadByChat[chat.id] > 0 && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs font-medium text-main">
                                  {unreadByChat[chat.id]}
                                </span>
                                <span className="w-2 h-2 bg-main rounded-full animate-pulse"></span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <p
                            className={`text-sm truncate flex-1 ${
                              chat.lastMessage
                                ? "text-gray-600"
                                : "text-gray-400 italic"
                            }`}
                          >
                            {chat.lastMessage || "بدأ محادثة جديدة"}
                          </p>
                          {isOrderChat && chat.amount && (
                            <span className="text-xs font-bold text-green-600 ml-2 whitespace-nowrap">
                              {chat.amount} ريال
                            </span>
                          )}
                        </div>
                        {isOrderChat && chat.otherUser && (
                          <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            {user.uid === chat.buyerId
                              ? "مقدم الخدمة: "
                              : "طالب الخدمة: "}
                            {chat.otherUser.fullName}
                            {isAdmin(chat.otherUser) && (
                              <img
                                src={adminBadge}
                                alt="Admin"
                                className="w-3.5 h-3.5 object-contain shrink-0"
                                title="مسؤول النظام"
                                loading="lazy"
                              />
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InboxPage;
