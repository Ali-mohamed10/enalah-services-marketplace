import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { parseDate, formatTime } from "../../utils/dateUtils";
import {
  HiChat,
  HiUser,
  HiChevronLeft,
  HiChevronRight,
  HiX,
  HiSearch,
  HiEye,
  HiTrash,
  HiBell,
} from "react-icons/hi";
import { supabase } from "../../lib/supabaseClient";
import { subscribeToMessages, fromDb } from "../../services/firebaseService";
import { batchGetUsers } from "../../utils/userCache";
import MessageAttachment from "../Chat/MessageAttachment";
import Lightbox from "../Chat/Lightbox";
import { toast } from "react-toastify";

const AdminAllChatsTable = ({ loading: parentLoading, onChatsCounted }) => {
  const [chats, setChats] = useState([]);
  const [filteredChats, setFilteredChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [usersCache, setUsersCache] = useState({});
  const [lightboxImage, setLightboxImage] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [remindingChatId, setRemindingChatId] = useState(null);

  const chatsPerPage = 10;
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  const handleDeleteMessage = async (messageId) => {
    try {
      // 1. Delete message row from Supabase
      const { error: delError } = await supabase
        .from("messages")
        .delete()
        .eq("id", messageId);
      if (delError) throw delError;
      
      // 2. Query remaining messages to find the new last message
      const { data: latestMsgs, error: qError } = await supabase
        .from("messages")
        .select("*")
        .eq("chat_id", selectedChat.id)
        .order("created_at", { ascending: false })
        .limit(1);

      if (qError) throw qError;

      let lastMessage = "";
      let lastMessageSenderId = "";
      let lastUpdated = new Date().toISOString();

      if (latestMsgs && latestMsgs.length > 0) {
        const latestMsg = latestMsgs[0];
        lastMessageSenderId = latestMsg.sender_id || "";
        lastUpdated = latestMsg.created_at || new Date().toISOString();

        if (latestMsg.text) {
          lastMessage = latestMsg.text;
        } else if (latestMsg.type) {
          const typeMap = {
            image: "📷 صورة",
            video: "🎥 فيديو",
            voice: "🎤 رسالة صوتية",
            audio: "🎵 مقطع صوتي",
            pdf: "📄 ملف PDF",
            doc: "📝 مستند",
            zip: "📦 ملف مضغوط"
          };
          lastMessage = typeMap[latestMsg.type] || "ملف مرفق";
        }
      }

      // 3. Update the chat row in Supabase
      const { error: updError } = await supabase
        .from("chats")
        .update({
          last_message: lastMessage,
          last_message_sender_id: lastMessageSenderId,
          last_updated: lastUpdated
        })
        .eq("id", selectedChat.id);

      if (updError) throw updError;

      // 4. Update parent chats list states instantly
      setChats(prev => prev.map(chat => {
        if (chat.id === selectedChat.id) {
          return { ...chat, lastMessage, lastMessageSenderId, lastUpdated };
        }
        return chat;
      }));
      setFilteredChats(prev => prev.map(chat => {
        if (chat.id === selectedChat.id) {
          return { ...chat, lastMessage, lastMessageSenderId, lastUpdated };
        }
        return chat;
      }));

      toast.success("تم حذف الرسالة بنجاح");
      setConfirmDeleteId(null);
    } catch (error) {
      console.error("Error deleting message:", error);
      toast.error("حدث خطأ أثناء حذف الرسالة");
    }
  };

  // Fetch all chats
  useEffect(() => {
    const fetchAllChats = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("chats")
          .select("*")
          .order("last_updated", { ascending: false })
          .limit(100);

        if (error) throw error;

        const fetchedChats = (data || [])
          .map(fromDb)
          .filter((chat) => chat.lastMessage && chat.lastMessage.trim() !== "");

        setChats(fetchedChats);
        setFilteredChats(fetchedChats);

        if (onChatsCounted) {
          onChatsCounted(fetchedChats.length);
        }

        // Fetch user data for all participants in parallel batch chunks
        const uniqueUids = new Set();
        fetchedChats.forEach((chat) => {
          if (chat.participants) {
            chat.participants.forEach((uid) => uniqueUids.add(uid));
          }
          if (chat.buyerId) uniqueUids.add(chat.buyerId);
          if (chat.sellerId) uniqueUids.add(chat.sellerId);
        });

        if (uniqueUids.size > 0) {
          const batchResults = await batchGetUsers(Array.from(uniqueUids));
          setUsersCache((prev) => ({ ...prev, ...batchResults }));
        }
      } catch (err) {
        console.error("Error fetching chats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAllChats();
  }, []);

  // Filter & Search Logic
  useEffect(() => {
    let result = chats.filter((c) => !c.orderId); // Only keep general chats

    // Filter by search term
    if (searchTerm.trim()) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter((c) => {
        const p1 = usersCache[c.participants?.[0]]?.fullName?.toLowerCase() || "";
        const p2 = usersCache[c.participants?.[1]]?.fullName?.toLowerCase() || "";
        const lastMsg = c.lastMessage?.toLowerCase() || "";

        return (
          p1.includes(lowerSearch) ||
          p2.includes(lowerSearch) ||
          lastMsg.includes(lowerSearch)
        );
      });
    }

    setFilteredChats(result);
    setCurrentPage(1);
  }, [searchTerm, chats, usersCache]);

  // Subscribe to messages when a chat is selected
  useEffect(() => {
    if (!selectedChat?.id) {
      setMessages([]);
      return;
    }

    setMessagesLoading(true);
    const unsubscribe = subscribeToMessages(selectedChat.id, async (msgs) => {
      setMessages(msgs);
      setMessagesLoading(false);
      
      // Auto scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);

      // Self-healing: update chat doc if lastMessage in Supabase doesn't match the actual latest message
      if (msgs.length > 0) {
        const actualLatestMsg = msgs[msgs.length - 1];
        let actualLastMessageText = actualLatestMsg.text || "";
        if (!actualLastMessageText && actualLatestMsg.type) {
          const typeMap = {
            image: "📷 صورة",
            video: "🎥 فيديو",
            voice: "🎤 رسالة صوتية",
            audio: "🎵 مقطع صوتي",
            pdf: "📄 ملف PDF",
            doc: "📝 مستند",
            zip: "📦 ملف مضغوط"
          };
          actualLastMessageText = typeMap[actualLatestMsg.type] || "ملف مرفق";
        }

        if (selectedChat.lastMessage !== actualLastMessageText) {
          try {
            await supabase.from("chats").update({
              last_message: actualLastMessageText,
              last_message_sender_id: actualLatestMsg.senderId,
              last_updated: actualLatestMsg.createdAt || new Date().toISOString(),
            }).eq("id", selectedChat.id);

            // Update parent chats lists locally
            setChats(prev => prev.map(c => {
              if (c.id === selectedChat.id) {
                return { ...c, lastMessage: actualLastMessageText };
              }
              return c;
            }));
            setFilteredChats(prev => prev.map(c => {
              if (c.id === selectedChat.id) {
                return { ...c, lastMessage: actualLastMessageText };
              }
              return c;
            }));
          } catch (e) {
            console.error("Error auto-fixing lastMessage:", e);
          }
        }
      } else {
        // Chat is empty but lastMessage in DB is not empty
        if (selectedChat.lastMessage !== "") {
          try {
            await supabase.from("chats").update({
              last_message: "",
              last_message_sender_id: "",
              last_updated: new Date().toISOString(),
            }).eq("id", selectedChat.id);

            setChats(prev => prev.map(c => {
              if (c.id === selectedChat.id) {
                return { ...c, lastMessage: "" };
              }
              return c;
            }));
            setFilteredChats(prev => prev.map(c => {
              if (c.id === selectedChat.id) {
                return { ...c, lastMessage: "" };
              }
              return c;
            }));
          } catch (e) {
            console.error("Error auto-fixing empty lastMessage:", e);
          }
        }
      }
    });

    return () => unsubscribe();
  }, [selectedChat?.id]);

  // Pagination Logic
  const indexOfLastChat = currentPage * chatsPerPage;
  const indexOfFirstChat = indexOfLastChat - chatsPerPage;
  const currentChats = filteredChats.slice(indexOfFirstChat, indexOfLastChat);
  const totalPages = Math.ceil(filteredChats.length / chatsPerPage);

  const formatDate = (timestamp) => {
    const date = parseDate(timestamp);
    if (!date) return "غير متوفر";
    try {
      return format(date, "dd MMMM yyyy - HH:mm", { locale: ar });
    } catch {
      return "غير متوفر";
    }
  };

  const getUserDisplay = (uid) => {
    const user = usersCache[uid];
    if (!user) return { fullName: "جاري التحميل...", profileImageBase64: null };
    return user;
  };

  const getChatParticipantsInfo = (chat, cache = usersCache) => {
    if (!chat) return { buyerUid: null, sellerUid: null, buyerUser: {}, sellerUser: {} };

    // 1. If chat already has explicit buyerId/sellerId, use them directly
    let sellerUid = chat.sellerId;
    let buyerUid = chat.buyerId;

    // 2. If missing, determine from participants' userType
    if (!sellerUid || !buyerUid) {
      const p0 = chat.participants?.[0];
      const p1 = chat.participants?.[1];
      const u0 = cache[p0];
      const u1 = cache[p1];

      // Check each participant's userType independently
      if (u0?.userType === "seller" && u1?.userType === "buyer") {
        sellerUid = p0;
        buyerUid = p1;
      } else if (u0?.userType === "buyer" && u1?.userType === "seller") {
        sellerUid = p1;
        buyerUid = p0;
      } else if (u0?.userType === "seller") {
        sellerUid = p0;
        buyerUid = p1;
      } else if (u1?.userType === "seller") {
        sellerUid = p1;
        buyerUid = p0;
      } else if (u0?.userType === "buyer") {
        buyerUid = p0;
        sellerUid = p1;
      } else if (u1?.userType === "buyer") {
        buyerUid = p1;
        sellerUid = p0;
      } else {
        // Fallback: use accountType field as secondary check
        if (u0?.accountType === "seller") {
          sellerUid = p0;
          buyerUid = p1;
        } else if (u1?.accountType === "seller") {
          sellerUid = p1;
          buyerUid = p0;
        } else {
          // Last resort: keep original order
          buyerUid = p0 || chat.buyerId;
          sellerUid = p1 || chat.sellerId;
        }
      }
    }

    const buyerUser = (buyerUid && cache[buyerUid]) || { fullName: "جاري التحميل...", profileImageBase64: null };
    const sellerUser = (sellerUid && cache[sellerUid]) || { fullName: "جاري التحميل...", profileImageBase64: null };

    return { buyerUid, sellerUid, buyerUser, sellerUser };
  };

  /**
   * Detects whether a message is purely a courtesy/gratitude/closing message
   * (e.g. "شكراً لك", "بارك الله فيكم", "يعطيك العافية") with NO actionable questions.
   */
  const isClosingOrGratitudeMessage = (text) => {
    if (!text || typeof text !== "string") return false;
    const clean = text.trim();
    if (!clean) return false;

    // 1. If it contains question marks, it's an actionable inquiry, NOT a pure closure
    if (/[؟?]/.test(clean)) return false;

    // 2. If it contains typical inquiry / request words, it's an inquiry
    const questionWords = [
      /\bهل\b/, /\bكم\b/, /\bمتى\b/, /\bكيف\b/, /\bأين\b/, /\bوين\b/, /\bوش\b/, /\bإيش\b/, /\bايش\b/,
      /\bممكن\b/, /\bلو سمحت\b/, /\bلو تكرمت\b/, /\bتقدر\b/, /\bأقدر\b/, /\bاقدر\b/,
      /\bأريد\b/, /\bاريد\b/, /\bمحتاج\b/, /\bأحتاج\b/, /\bاحتاج\b/, /\bبكم\b/,
      /\bهل بالإمكان\b/, /\bمتاح\b/, /\bتفاصيل\b/, /\bاستفسار\b/, /\bمشكلة\b/, /\bتعديل\b/
    ];
    if (questionWords.some((regex) => regex.test(clean))) {
      return false;
    }

    // 3. Positive indicators of gratitude, closing, praise, or acknowledgment
    const gratitudePhrases = [
      /(?:شكراً|شكرا)/, /مشكور/, /أشكرك/, /اشكرك/, /العفو/,
      /بارك الله/, /جزاك الله/, /الله يعطيك/, /يعطيك العافية/, /الله يعافيك/,
      /سعدت بالتعامل/, /سعدت بسرعة/, /ما قصرت/, /تسلم/, /بيض الله وجهك/,
      /بالتوفيق/, /موفق/, /موفقين/, /في أمان الله/, /في حفظ الله/,
      /ألف عافية/, /تسلم يمينك/, /تمام/, /ممتاز/, /أحسنت/, /احسنت/, /سلمت/
    ];

    return gratitudePhrases.some((regex) => regex.test(clean));
  };

  /**
   * Determine if a chat has an unanswered inquiry pending for >= 24h or >= 48h.
   * Differentiates whether we are waiting for the Seller or Buyer to reply.
   */
  const getChatStatus = (chat) => {
    if (!chat || !chat.lastMessage || !chat.lastMessageSenderId || !chat.participants) return null;
    const { buyerUid, sellerUid } = getChatParticipantsInfo(chat, usersCache);
    const isSenderBuyer = chat.lastMessageSenderId === buyerUid;
    const isSenderSeller = chat.lastMessageSenderId === sellerUid;

    const lastDate = parseDate(chat.lastUpdated || chat.updatedAt || chat.createdAt);
    const lastTimeMs = lastDate ? lastDate.getTime() : null;

    if (!lastTimeMs) return null;

    const diffMs = Date.now() - lastTimeMs;
    const hours = Math.floor(diffMs / (3600 * 1000));

    // Waiting for seller if the sender was the buyer; waiting for buyer if the sender was the seller
    const waitingFor = isSenderBuyer ? "seller" : isSenderSeller ? "buyer" : "receiver";
    const waitingForLabel = waitingFor === "seller" ? "البائع" : waitingFor === "buyer" ? "المشتري" : "الطرف الآخر";

    const isClosing = isClosingOrGratitudeMessage(chat.lastMessage);
    const isRead = Boolean(chat.lastMessageRead);
    const isUnanswered = hours >= 24 && !isClosing && !isRead;

    return {
      hours,
      waitingFor,
      waitingForLabel,
      isSenderBuyer,
      isSenderSeller,
      isClosing,
      isRead,
      isUnanswered,
      isVeryLate: hours >= 48 && isUnanswered,
      reminderSent: Boolean(chat.reminder24hSent),
      reminderCount: chat.unansweredReminderCount || (chat.reminder48hSent ? 2 : chat.reminder24hSent ? 1 : 0),
    };
  };

  /**
   * Manually trigger an email reminder to the pending recipient (Seller or Buyer) for a specific chat.
   */
  const handleManualReminder = async (chatId, targetLabel = "المستخدم") => {
    if (!chatId || remindingChatId) return;
    setRemindingChatId(chatId);

    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || "https://backend-marketplaces.vercel.app";
      const response = await fetch(`${backendUrl}/api/cron-remind-unanswered`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ chatId }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(`تم إرسال إيميل التذكير إلى ${targetLabel} بنجاح! ✉️`);

        // Update local state so badge and button instantly reflect the reminder
        const updater = (prevList) =>
          prevList.map((c) =>
            c.id === chatId
              ? {
                  ...c,
                  reminder24hSent: true,
                  unansweredReminderCount: (c.unansweredReminderCount || 0) + 1,
                }
              : c
          );

        setChats(updater);
        setFilteredChats(updater);

        if (selectedChat && selectedChat.id === chatId) {
          setSelectedChat((prev) => ({
            ...prev,
            reminder24hSent: true,
            unansweredReminderCount: (prev.unansweredReminderCount || 0) + 1,
          }));
        }
      } else {
        toast.error(data.message || "تعذر إرسال التذكير، يرجى المحاولة لاحقاً");
      }
    } catch (err) {
      console.error("Manual reminder error:", err);
      toast.error("حدث خطأ أثناء الاتصال بالخادم لإرسال التذكير");
    } finally {
      setRemindingChatId(null);
    }
  };

  if (parentLoading || loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 my-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-2xl shadow-lg animate-fade-up my-8 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-linear-to-r from-white to-gray-50">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <HiChat className="text-main w-7 h-7" />
              مراقبة المحادثات العامة
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              متابعة المحادثات العامة الجارية بين المستخدمين
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="بحث بالاسم أو الخدمة..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full md:w-64 pl-4 pr-10 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-main/20 focus:border-main transition-all text-sm"
              />
              <HiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>

            {/* Filter removed */}
          </div>
        </div>

        {/* Table Content */}
        {filteredChats.length === 0 ? (
          <div className="p-12 text-center">
            <HiChat className="w-16 h-16 text-gray-300 mx-auto mb-4 animate-bounce" />
            <h3 className="text-lg font-semibold text-gray-700 mb-1">
              لا توجد محادثات مطابقة
            </h3>
            <p className="text-gray-500 text-sm">
              لم نجد أي محادثات تطابق اختيارات البحث الحالية
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" dir="rtl">
              <thead className="bg-gray-50/75 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">
                    المشارك الأول (المشتري)
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">
                    المشارك الثاني (البائع)
                  </th>

                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">
                    آخر رسالة
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">
                    آخر تحديث
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">
                    إجراء
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {currentChats.map((chat, idx) => {
                  const { buyerUser, sellerUser } = getChatParticipantsInfo(chat, usersCache);

                  return (
                    <tr
                      key={chat.id}
                      className="hover:bg-main-soft/30 transition-colors duration-150 animate-fade-in"
                      style={{ animationDelay: `${idx * 0.03}s` }}
                    >
                      {/* Buyer */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link
                          to={buyerUser.username ? `/user/${buyerUser.username}` : "#"}
                          className={`flex items-center gap-3 group ${buyerUser.username ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          {buyerUser.profileImageUrl || buyerUser.profileImageBase64 || buyerUser.profilePicture || buyerUser.photoURL ? (
                            <img
                              src={buyerUser.profileImageUrl || buyerUser.profileImageBase64 || buyerUser.profilePicture || buyerUser.photoURL}
                              alt={buyerUser.fullName}
                              className="w-9 h-9 rounded-full object-cover border border-gray-100 shadow-xs"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                                if (e.currentTarget.nextSibling) {
                                  e.currentTarget.nextSibling.style.display = "flex";
                                }
                              }}
                            />
                          ) : null}
                          <div
                            className="w-9 h-9 rounded-full bg-main-soft flex items-center justify-center text-main text-sm font-bold shrink-0"
                            style={{
                              display: buyerUser.profileImageUrl || buyerUser.profileImageBase64 || buyerUser.profilePicture || buyerUser.photoURL
                                ? "none"
                                : "flex",
                            }}
                          >
                            <HiUser className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-gray-900 leading-tight group-hover:text-main transition-colors">
                              {buyerUser.fullName}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              @{buyerUser.username || "buyer"}
                            </div>
                          </div>
                        </Link>
                      </td>

                      {/* Seller */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link
                          to={sellerUser.username ? `/user/${sellerUser.username}` : "#"}
                          className={`flex items-center gap-3 group ${sellerUser.username ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          {sellerUser.profileImageUrl || sellerUser.profileImageBase64 || sellerUser.profilePicture || sellerUser.photoURL ? (
                            <img
                              src={sellerUser.profileImageUrl || sellerUser.profileImageBase64 || sellerUser.profilePicture || sellerUser.photoURL}
                              alt={sellerUser.fullName}
                              className="w-9 h-9 rounded-full object-cover border border-gray-100 shadow-xs"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                                if (e.currentTarget.nextSibling) {
                                  e.currentTarget.nextSibling.style.display = "flex";
                                }
                              }}
                            />
                          ) : null}
                          <div
                            className="w-9 h-9 rounded-full bg-main-soft flex items-center justify-center text-main text-sm font-bold shrink-0"
                            style={{
                              display: sellerUser.profileImageUrl || sellerUser.profileImageBase64 || sellerUser.profilePicture || sellerUser.photoURL
                                ? "none"
                                : "flex",
                            }}
                          >
                            <HiUser className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-gray-900 leading-tight group-hover:text-main transition-colors">
                              {sellerUser.fullName}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              @{sellerUser.username || "seller"}
                            </div>
                          </div>
                        </Link>
                      </td>



                      {/* Last Message */}
                      <td className="px-6 py-4 max-w-[200px] truncate">
                        <p className="text-sm text-gray-600 truncate" title={chat.lastMessage}>
                          {chat.lastMessage || "بدأت محادثة جديدة"}
                        </p>
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div>{formatDate(chat.lastUpdated || chat.updatedAt || chat.createdAt)}</div>
                        {/* Unanswered Status Badges */}
                        {(() => {
                          const status = getChatStatus(chat);
                          if (!status) return null;
                          if (status.isClosing) {
                            return (
                              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  ✅ شكر / منتهية
                                </span>
                              </div>
                            );
                          }
                          if (status.isRead && status.hours >= 24) {
                            return (
                              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                                  👀 تمت القراءة
                                </span>
                              </div>
                            );
                          }
                          if (!status.isUnanswered) return null;
                          return (
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              {status.isVeryLate ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
                                  ⏳ تأخر {status.waitingForLabel} ({status.hours} س)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  🟡 بانتظار {status.waitingForLabel} ({status.hours} س)
                                </span>
                              )}
                              {status.reminderSent && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                  ✉️ تم التذكير
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Action */}
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {(() => {
                            const status = getChatStatus(chat);
                            if (status && status.isUnanswered) {
                              return (
                                <button
                                  onClick={() => handleManualReminder(chat.id, status.waitingForLabel)}
                                  disabled={remindingChatId === chat.id}
                                  title={`إرسال إيميل تذكير إلى ${status.waitingForLabel} فوراً`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-bold transition-all border border-amber-200 cursor-pointer disabled:opacity-50"
                                >
                                  <HiBell className={`w-3.5 h-3.5 ${remindingChatId === chat.id ? "animate-spin text-amber-600" : ""}`} />
                                  <span>تذكير {status.waitingForLabel}</span>
                                </button>
                              );
                            }
                            return null;
                          })()}
                          <button
                            onClick={() => setSelectedChat(chat)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-main-soft hover:bg-main-soft/80 text-main rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            <HiEye className="w-4 h-4" />
                            عرض
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-gray-600 whitespace-nowrap">
              عرض {indexOfFirstChat + 1} -{" "}
              {Math.min(indexOfLastChat, filteredChats.length)} من{" "}
              {filteredChats.length}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <HiChevronRight className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-1 flex-wrap justify-center">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                      currentPage === page
                        ? "bg-main text-white shadow-sm"
                        : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <HiChevronLeft className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Chat Details Modal */}
      {selectedChat && (
        <div
          onClick={() => setSelectedChat(null)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden animate-modal-in"
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-main-muted via-main to-main-muted px-6 py-4 text-white flex items-center justify-between shrink-0 shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center">
                  <HiChat className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">
                    معاينة محادثة عامة
                  </h3>
                  <p className="text-xs text-main-soft mt-0.5">
                    معاينة الرسائل والمرفقات بين الطرفين
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedChat(null)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <HiX className="w-6 h-6" />
              </button>
            </div>

            {/* Participants Bar */}
            <div className="bg-gray-50 border-b border-gray-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4 shrink-0 text-sm">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-gray-700">المشتري:</span>
                <span className="font-bold text-gray-900">
                  {getChatParticipantsInfo(selectedChat, usersCache).buyerUser.fullName}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-gray-700">البائع:</span>
                <span className="font-bold text-gray-900">
                  {getChatParticipantsInfo(selectedChat, usersCache).sellerUser.fullName}
                </span>
              </div>
            </div>

            {/* Unanswered Reminder Bar inside Modal */}
            {(() => {
              const status = getChatStatus(selectedChat);
              if (!status || !status.isUnanswered) return null;
              return (
                <div className="bg-amber-50/90 border-b border-amber-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                    <span>
                      ⚠️ <strong>رسالة معلقة:</strong> مرت <strong>{status.hours} ساعة</strong> على آخر رسالة دون رد من {status.waitingForLabel}
                      {selectedChat.reminder24hSent ? " (تم إرسال تذكير سابق)" : ""}.
                    </span>
                  </div>
                  <button
                    onClick={() => handleManualReminder(selectedChat.id, status.waitingForLabel)}
                    disabled={remindingChatId === selectedChat.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    <HiBell className={`w-3.5 h-3.5 ${remindingChatId === selectedChat.id ? "animate-spin" : ""}`} />
                    {remindingChatId === selectedChat.id ? "جاري الإرسال..." : `إرسال تذكير إلى ${status.waitingForLabel} الآن`}
                  </button>
                </div>
              );
            })()}

            {/* Messages Body */}
            <div
              ref={messagesContainerRef}
              className="flex-1 overflow-y-auto p-6 bg-gray-50/50 space-y-4"
            >
              {messagesLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-main"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center text-gray-500 my-12">
                  لا توجد رسائل في هذه المحادثة
                </div>
              ) : (
                messages.map((msg) => {
                  const isSystem = msg.senderId === "system" || msg.type === "system";
                  if (isSystem) {
                    return (
                      <div key={msg.id} className="flex justify-center my-2">
                        <span className="bg-gray-200 text-gray-700 px-4 py-1.5 rounded-full text-xs font-medium">
                          {msg.text}
                        </span>
                      </div>
                    );
                  }

                  const { buyerUid } = getChatParticipantsInfo(selectedChat, usersCache);
                  const isBuyer = msg.senderId === buyerUid;
                  const sender = getUserDisplay(msg.senderId);

                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isBuyer ? "justify-end" : "justify-start"} items-center gap-2 group`}
                    >
                      {!isBuyer && (
                        <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 shrink-0 flex items-center justify-center text-xs font-bold overflow-hidden self-start">
                          {sender.profileImageUrl || sender.profileImageBase64 || sender.profilePicture || sender.photoURL ? (
                            <img src={sender.profileImageUrl || sender.profileImageBase64 || sender.profilePicture || sender.photoURL} alt={sender.fullName} className="w-full h-full object-cover" />
                          ) : (
                            sender.fullName?.[0]
                          )}
                        </div>
                      )}
                      
                      {isBuyer && (
                        <div className={`transition-opacity duration-200 ${confirmDeleteId === msg.id ? "opacity-100" : ""}`}>
                          {confirmDeleteId === msg.id ? (
                            <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded-xl p-1.5 text-xs shrink-0">
                              <span className="text-red-700 font-semibold px-1">تأكيد؟</span>
                              <button
                                onClick={() => handleDeleteMessage(msg.id)}
                                className="px-2 py-0.5 bg-red-600 text-white rounded hover:bg-red-700 text-[10px] font-bold transition-colors"
                              >
                                نعم
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-0.5 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-[10px] font-bold transition-colors"
                              >
                                لا
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteId(msg.id)}
                              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all shrink-0"
                              title="حذف الرسالة"
                            >
                              <HiTrash className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}

                      <div
                        className={`max-w-[70%] p-3.5 rounded-2xl ${
                          isBuyer
                            ? "bg-main text-white rounded-br-none"
                            : "bg-white text-gray-800 border border-gray-100 rounded-bl-none shadow-xs"
                        }`}
                      >
                        {/* Sender Name */}
                        <p className={`text-[10px] font-bold mb-1 ${isBuyer ? "text-main-soft" : "text-gray-400"}`}>
                          {sender.fullName}
                        </p>

                        {/* Attachments */}
                        <div className="mb-1 text-gray-900">
                          <MessageAttachment
                            msg={msg}
                            chatId={selectedChat.id}
                            onImageClick={(img) => setLightboxImage(img)}
                          />
                        </div>

                        {/* Text */}
                        {msg.text && (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap font-medium">
                            {msg.text}
                          </p>
                        )}

                        {/* Time */}
                        <span className={`text-[9px] block text-left mt-1.5 ${isBuyer ? "text-main-soft" : "text-gray-400"}`}>
                          {formatTime(msg.createdAt, "الآن")}
                        </span>
                      </div>

                      {!isBuyer && (
                        <div className={`transition-opacity duration-200 ${confirmDeleteId === msg.id ? "opacity-100" : ""}`}>
                          {confirmDeleteId === msg.id ? (
                            <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded-xl p-1.5 text-xs shrink-0">
                              <span className="text-red-700 font-semibold px-1">تأكيد؟</span>
                              <button
                                onClick={() => handleDeleteMessage(msg.id)}
                                className="px-2 py-0.5 bg-red-600 text-white rounded hover:bg-red-700 text-[10px] font-bold transition-colors"
                              >
                                نعم
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-0.5 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-[10px] font-bold transition-colors"
                              >
                                لا
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteId(msg.id)}
                              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all shrink-0"
                              title="حذف الرسالة"
                            >
                              <HiTrash className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}

                      {isBuyer && (
                        <div className="w-8 h-8 rounded-full bg-main-soft text-main shrink-0 flex items-center justify-center text-xs font-bold overflow-hidden self-start">
                          {sender.profileImageBase64 ? (
                            <img src={sender.profileImageBase64} alt={sender.fullName} className="w-full h-full object-cover" />
                          ) : (
                            sender.fullName?.[0]
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-100 border-t border-gray-200 px-6 py-4 flex items-center justify-between shrink-0">
              <span className="text-xs text-yellow-800 font-bold bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></span>
                وضع القراءة والمراقبة فقط
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedChat(null)}
                  className="px-5 py-2 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 text-sm font-semibold transition-colors"
                >
                  إغلاق
                </button>

              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox for Images */}
      {lightboxImage && (
        <Lightbox
          image={lightboxImage.src}
          alt={lightboxImage.alt}
          onClose={() => setLightboxImage(null)}
        />
      )}
    </>
  );
};

export default AdminAllChatsTable;
