import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import "./ChatPage.css";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { chatService } from "../../services/chatService";
import {
  getOrderByChatId,
  getChatById,
  getUserPublicData,
} from "../../services/firebaseService";
import { isAdmin } from "../../utils/adminUtils";
import adminBadge from "../../assets/imgs/admin-logo.webp";
import { formatTime as safeFormatTime, formatDate as safeFormatDate } from "../../utils/dateUtils";
import {
  Send,
  ArrowForward,
  AttachFile,
  Close,
  Image as ImageIcon,
  Videocam,
  Audiotrack,
  VideoFile,
  AudioFile,
  Mic,
  Description,
  FolderZip,
  ShoppingBag,
  Receipt,
  ExpandMore,
  ExpandLess,
  AccountCircle,
  Warning,
  KeyboardArrowDown,
} from "@mui/icons-material";
import Loader from "../../Components/Loader";
import { toast } from "react-toastify";
import { processFile } from "../../utils/base64";
import { ACCEPTED_TYPES } from "../../utils/files";
import MessageAttachment from "../../Components/Chat/MessageAttachment";
import { useVoiceRecorder } from "../../hooks/useVoiceRecorder";
import VoiceRecorderUI from "../../Components/Chat/VoiceRecorderUI";
import { useUserOnlineStatus } from "../../hooks/useUserOnlineStatus";
import { useAutoScroll } from "../../hooks/useAutoScroll";
import ChatOrderActions from "../../Components/Chat/ChatOrderActions";
import RatingModal from "../../Components/Rating/RatingModal";
import { checkReviewExists } from "../../services/firebaseService";
import Lightbox from "../../Components/Chat/Lightbox";
import { checkForbiddenContactInfo } from "../../utils/contentFilter";

/**
 * ChatPage Component
 * Full chat interface with order integration
 * - Displays messages between buyer and seller
 * - Shows "Mark as Received" button for buyers
 * - Supports file attachments and voice messages
 */

// ── Memoized sub-components ────────────────────────────────────

/** Single file preview chip in the input area */
const FilePreviewChip = React.memo(({ fileObj, index, onRemove }) => {
  const iconMap = {
    image: (
      <ImageIcon className="text-primary flex-shrink-0" sx={{ fontSize: 18 }} />
    ),
    video: (
      <Videocam
        className="text-purple-500 flex-shrink-0"
        sx={{ fontSize: 18 }}
      />
    ),
    audio: (
      <Audiotrack
        className="text-warning flex-shrink-0"
        sx={{ fontSize: 18 }}
      />
    ),
    zip: (
      <FolderZip
        className="text-yellow-600 flex-shrink-0"
        sx={{ fontSize: 18 }}
      />
    ),
  };

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-primary-soft border border-primary/10 rounded-xl text-sm max-w-55 chat-file-chip">
      {iconMap[fileObj.type] || (
        <Description
          className="text-gray-500 flex-shrink-0"
          sx={{ fontSize: 18 }}
        />
      )}
      <span className="truncate text-foreground-muted text-xs font-medium">
        {fileObj.file.name}
      </span>
      <button
        type="button"
        onClick={() => onRemove(index)}
        className="p-0.5 hover:bg-primary/10 rounded-full text-gray-400 hover:text-danger transition-colors flex-shrink-0"
        aria-label="إزالة الملف"
      >
        <Close sx={{ fontSize: 14 }} />
      </button>
    </div>
  );
});
FilePreviewChip.displayName = "FilePreviewChip";

/** System message bubble */
const SystemMessage = React.memo(({ msg }) => (
  <div className="flex justify-center my-3 animate-fade-in">
    <div className="bg-linear-to-r from-primary-soft to-surface-alt border border-primary/10 text-primary px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-sm">
      <span>📢</span>
      {msg.text}
    </div>
  </div>
));
SystemMessage.displayName = "SystemMessage";

/** Scroll-to-bottom FAB */
const ScrollToBottomFab = React.memo(({ visible, onClick }) => (
  <button
    onClick={onClick}
    className={`chat-scroll-fab ${visible ? "chat-scroll-fab--visible" : ""}`}
    aria-label="الذهاب لأحدث الرسائل"
  >
    <KeyboardArrowDown sx={{ fontSize: 22 }} />
  </button>
));
ScrollToBottomFab.displayName = "ScrollToBottomFab";

const ChatPage = () => {
  const { chatId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [otherUser, setOtherUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [chatData, setChatData] = useState(null);
  const [showOrderActions, setShowOrderActions] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [lightbox, setLightbox] = useState({ isOpen: false, src: "", alt: "" });

  const [showWarning, setShowWarning] = useState(() => {
    const saved = localStorage.getItem("chatWarningVisible");
    return saved !== null ? JSON.parse(saved) : true;
  });

  const toggleWarning = useCallback(() => {
    setShowWarning((prev) => {
      const newVal = !prev;
      localStorage.setItem("chatWarningVisible", JSON.stringify(newVal));
      return newVal;
    });
  }, []);

  // File Input Refs
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const docInputRef = useRef(null);
  const zipInputRef = useRef(null);
  const textareaRef = useRef(null);

  const {
    isRecording,
    formattedTime,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useVoiceRecorder();

  // Monitor other user's online status
  const { isOnline } = useUserOnlineStatus(otherUser?.id);

  // Auto-scroll management
  const {
    messagesEndRef,
    messagesContainerRef,
    scrollToBottom,
    isUserScrolling,
    handleScroll,
    onMediaLoad,
  } = useAutoScroll(messages);

  // Instantly position scroll at bottom BEFORE paint on first load / message updates
  useLayoutEffect(() => {
    if (messagesContainerRef.current && messages.length > 0) {
      messagesContainerRef.current.scrollTop =
        messagesContainerRef.current.scrollHeight;
    }
  }, [messages.length]);

  // Fetch chat and order details
  const fetchChatAndOrderDetails = useCallback(async () => {
    if (!user || !chatId) return;

    try {
      let resolvedChat = null;
      let resolvedOtherUser = null;
      let resolvedOrder = null;

      // Fetch chat document
      const chat = await getChatById(chatId);
      if (chat) {
        resolvedChat = chat;

        // Get other user from participants
        const otherUserId = chat.participants?.find((id) => id !== user.uid);
        if (otherUserId) {
          const u = await getUserPublicData(otherUserId);
          if (u) resolvedOtherUser = { id: otherUserId, ...u };
        }

        // If chat has orderId, fetch order
        if (chat.orderId) {
          const order = await getOrderByChatId(chatId);
          if (order) {
            resolvedOrder = order;
          }
        }
      } else {
        // Fallback when chat document does not exist yet (new chat before first message)
        if (chatId && chatId.includes("_")) {
          const otherUserId = chatId.split("_").find((id) => id !== user.uid);
          if (otherUserId) {
            const u = await getUserPublicData(otherUserId);
            if (u) resolvedOtherUser = { id: otherUserId, ...u };
          }
        }
      }

      // Also try to get order by chatId from orders collection
      if (!resolvedOrder) {
        const order = await getOrderByChatId(chatId);
        if (order) {
          resolvedOrder = order;
        }
      }

      if (resolvedChat) setChatData(resolvedChat);
      if (resolvedOtherUser) setOtherUser(resolvedOtherUser);
      if (resolvedOrder) setOrderData(resolvedOrder);
    } catch (error) {
      console.error("Error fetching chat details:", error);
    } finally {
      setLoading(false);
    }
  }, [chatId, user]);

  // Fetch chat details on mount
  useEffect(() => {
    fetchChatAndOrderDetails();
  }, [fetchChatAndOrderDetails]);

  // Subscribe to messages and mark as read in real-time
  useEffect(() => {
    if (!chatId || !user) return;

    // Mark all existing messages as read when opening the chat
    chatService.markChatMessagesAsRead(chatId, user.uid);

    const unsubscribe = chatService.subscribeToMessages(chatId, (msgs) => {
      setMessages(msgs);

      // Mark new messages as read in real-time while user is viewing
      msgs.forEach((msg) => {
        // Skip system messages
        if (msg.senderId === "system" || msg.type === "system") return;

        // Skip own messages (already marked as read)
        if (msg.senderId === user.uid) return;

        // Check if message is already read by current user
        const readBy = msg.readBy || {};
        if (!readBy[user.uid]) {
          // Mark as read immediately
          chatService
            .markMessageAsRead(chatId, msg.id, user.uid)
            .catch((error) => {
              console.error("Error marking message as read:", error);
            });
        }
      });
    });

    return () => unsubscribe();
  }, [chatId, user]);

  const handleFileSelect = useCallback((type) => {
    setShowAttachmentMenu(false);
    const refMap = {
      image: imageInputRef,
      video: videoInputRef,
      audio: audioInputRef,
      doc: docInputRef,
      zip: zipInputRef,
    };
    refMap[type]?.current?.click();
  }, []);

  const onFileChange = useCallback(async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    try {
      setIsUploading(true);
      const newFiles = [];
      for (const file of files) {
        const processed = await processFile(file);
        newFiles.push({ file, ...processed });
      }
      setSelectedFiles((prev) => [...prev, ...newFiles]);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsUploading(false);
      e.target.value = null;
    }
  }, []);

  const handleRemoveFile = useCallback((index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSendMessage = useCallback(
    async (e) => {
      e.preventDefault();
      if (!user) {
        toast.error("يجب تسجيل الدخول لإرسال رسالة");
        return;
      }
      if (
        (!newMessage.trim() && selectedFiles.length === 0) ||
        !otherUser ||
        isUploading
      )
        return;

      // Check for forbidden off-platform contact info
      if (newMessage.trim()) {
        const contactCheck = checkForbiddenContactInfo(newMessage);
        if (contactCheck.isForbidden) {
          toast.error(contactCheck.reason, { autoClose: 7000 });
          return;
        }
      }

      try {
        setIsUploading(true);

        if (newMessage.trim() && selectedFiles.length === 0) {
          const textMessageData = {
            text: newMessage,
            type: "text",
          };
          await chatService.sendMessage(
            chatId,
            user.uid,
            otherUser.id,
            textMessageData,
          );
        } else if (selectedFiles.length > 0) {
          const { uploadFile } = await import("../../services/storageService");
          for (let i = 0; i < selectedFiles.length; i++) {
            const fileObj = selectedFiles[i];

            // Upload file to storage
            const storagePath = `chat/${chatId}/${Date.now()}_${fileObj.fileName}`;
            const downloadUrl = await uploadFile(fileObj.file, storagePath);

            const messageData = {
              text: i === 0 ? newMessage : "", // attach text to the first file message
              type: fileObj.type,
              content: downloadUrl,
              fileName: fileObj.fileName,
              fileSize: fileObj.fileSize,
            };
            await chatService.sendMessage(
              chatId,
              user.uid,
              otherUser.id,
              messageData,
            );
          }
        }

        setNewMessage("");
        setSelectedFiles([]);
        if (textareaRef.current) {
          textareaRef.current.style.height = "auto";
        }
        scrollToBottom();
      } catch (error) {
        console.error("Error sending message:", error);
        toast.error("حدث خطأ أثناء إرسال الرسالة");
      } finally {
        setIsUploading(false);
      }
    },
    [
      user,
      newMessage,
      selectedFiles,
      otherUser,
      isUploading,
      chatId,
      scrollToBottom,
    ],
  );

  const handleStartRecording = useCallback(() => {
    if (!user) {
      toast.error("يجب تسجيل الدخول لإرسال رسالة صوتية");
      return;
    }
    startRecording();
  }, [user, startRecording]);

  const handleStopRecording = useCallback(async () => {
    const result = await stopRecording();
    if (!result || !result.blob) return;

    if (result.blob.size > 3 * 1024 * 1024) {
      toast.error("حجم الرسالة الصوتية أكبر من المسموح به (3 ميجا)");
      return;
    }

    try {
      setIsUploading(true);
      const { uploadFile } = await import("../../services/storageService");

      const storagePath = `chat/${chatId}/voice_${Date.now()}.webm`;
      const downloadUrl = await uploadFile(result.blob, storagePath);

      const messageData = {
        text: "",
        type: "voice",
        content: downloadUrl,
        fileName: `voice_${Date.now()}.webm`,
        fileSize: result.blob.size,
        duration: result.duration,
      };

      await chatService.sendMessage(
        chatId,
        user.uid,
        otherUser.id,
        messageData,
      );
      scrollToBottom();
    } catch (error) {
      console.error("Error sending voice message:", error);
      toast.error("حدث خطأ أثناء إرسال الرسالة الصوتية");
    } finally {
      setIsUploading(false);
    }
  }, [stopRecording, chatId, user, otherUser, scrollToBottom]);

  // Callback when order status changes
  const handleOrderStatusChange = useCallback(() => {
    fetchChatAndOrderDetails();
  }, [fetchChatAndOrderDetails]);

  // Check if order is completed and show rating modal if needed
  useEffect(() => {
    const checkAndShowRatingModal = async () => {
      if (
        !orderData ||
        !user ||
        orderData.status !== "completed" ||
        orderData.buyerId !== user.uid
      ) {
        return;
      }

      try {
        const reviewExists = await checkReviewExists(orderData.id);
        if (!reviewExists) {
          setShowRatingModal(true);
        }
      } catch (error) {
        console.error("Error checking review existence:", error);
      }
    };

    checkAndShowRatingModal();
  }, [orderData, user]);

  // Handle Enter key:
  // - On mobile/touch devices: Enter inserts a newline (users send via the UI Send button)
  // - On desktop physical keyboards: Enter sends, Shift+Enter inserts a newline
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter") {
        const isTouchOrMobile =
          typeof window !== "undefined" &&
          (window.matchMedia("(max-width: 768px)").matches ||
            window.matchMedia("(pointer: coarse)").matches ||
            /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
              navigator.userAgent,
            ));

        if (isTouchOrMobile) {
          // On mobile, allow the default textarea newline behavior
          return;
        }

        if (!e.shiftKey) {
          e.preventDefault();
          handleSendMessage(e);
        }
      }
    },
    [handleSendMessage],
  );

  // Format timestamp
  const formatTime = useCallback((val) => {
    return safeFormatTime(val, "الآن");
  }, []);

  // Lightbox handler
  const handleImageClick = useCallback((imgData) => {
    setLightbox({ ...imgData, isOpen: true });
  }, []);

  const closeLightbox = useCallback(() => {
    setLightbox((prev) => ({ ...prev, isOpen: false }));
  }, []);

  // Memoize grouped messages by date
  const groupedMessages = useMemo(() => {
    if (!messages.length) return [];

    const groups = [];
    let currentDate = "";

    messages.forEach((msg) => {
      const msgDate = safeFormatDate(msg.createdAt, {
        year: "numeric",
        month: "long",
        day: "numeric",
      }, "اليوم");

      if (msgDate !== currentDate) {
        currentDate = msgDate;
        groups.push({ type: "date", date: msgDate, id: `date-${msgDate}` });
      }
      groups.push({ type: "message", data: msg, id: msg.id });
    });

    return groups;
  }, [messages]);

  if (loading) return <Loader />;

  return (
    <div className="flex flex-col h-dvh bg-gray-50 chat-page" dir="rtl">
      {/* ── Chat Header ───────────────────────────── */}
      <header className="chat-header">
        <div className="flex items-center gap-1 min-w-0">
          <button
            onClick={() => navigate(-1)}
            className="chat-header__back"
            aria-label="رجوع"
          >
            <ArrowForward sx={{ fontSize: 22 }} />
          </button>

          {otherUser ? (
            <div
              className="chat-header__user"
              onClick={() => navigate(`/user/${otherUser.username}`)}
              role="link"
              tabIndex={0}
              onKeyDown={(e) =>
                e.key === "Enter" && navigate(`/user/${otherUser.username}`)
              }
            >
              <div className="chat-header__avatar">
                {otherUser.profileImageUrl || otherUser.profileImageBase64 || otherUser.profilePicture || otherUser.photoURL ? (
                  <img
                    loading="lazy"
                    src={otherUser.profileImageUrl || otherUser.profileImageBase64 || otherUser.profilePicture || otherUser.photoURL}
                    alt={otherUser.fullName}
                    className="chat-header__avatar-img"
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
                    width: 38,
                    height: 38,
                    display: otherUser.profileImageUrl || otherUser.profileImageBase64 || otherUser.profilePicture || otherUser.photoURL
                      ? "none"
                      : "block",
                  }}
                />
                <span
                  className={`chat-header__status-dot ${isOnline ? "chat-header__status-dot--online" : ""}`}
                />
              </div>
              <div className="min-w-0">
                <h1 className="chat-header__name">
                  {otherUser.fullName}
                  {isAdmin(otherUser) && (
                    <img
                      src={adminBadge}
                      alt="Admin"
                      className="w-4 h-4 object-contain inline-block mr-1"
                      title="مسؤول النظام"
                      loading="lazy"
                    />
                  )}
                </h1>
                <p className="chat-header__subtitle">
                  {isOnline ? "متصل الآن" : otherUser.jobTitle || "مستخدم"}
                </p>
              </div>
            </div>
          ) : (
            <div className="h-9 w-28 rounded-lg skeleton" />
          )}
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-1.5">
          {orderData && (
            <div className="chat-header__order-badge">
              <ShoppingBag sx={{ fontSize: 16 }} />
              <span>{orderData.amount} ريال</span>
            </div>
          )}

          {orderData && orderData.status === "in_progress" && (
            <button
              onClick={() => setShowOrderActions(!showOrderActions)}
              className="chat-header__action-btn"
              title={
                showOrderActions ? "إخفاء إجراءات الطلب" : "إظهار إجراءات الطلب"
              }
            >
              <Receipt sx={{ fontSize: 18 }} />
              {showOrderActions ? (
                <ExpandLess
                  className="absolute -bottom-1 -left-1 bg-white rounded-full"
                  sx={{ fontSize: 12 }}
                />
              ) : (
                <ExpandMore
                  className="absolute -bottom-1 -left-1 bg-white rounded-full"
                  sx={{ fontSize: 12 }}
                />
              )}
            </button>
          )}

          {/* Warning Toggle */}
          <button
            onClick={toggleWarning}
            className={`chat-header__action-btn ${showWarning ? "chat-header__action-btn--active" : ""}`}
            title={showWarning ? "إخفاء التنبيه" : "إظهار التنبيه"}
          >
            <Warning sx={{ fontSize: 18 }} />
            {showWarning ? (
              <ExpandLess
                className="absolute -bottom-1 -left-1 bg-white rounded-full"
                sx={{ fontSize: 12 }}
              />
            ) : (
              <ExpandMore
                className="absolute -bottom-1 -left-1 bg-white rounded-full"
                sx={{ fontSize: 12 }}
              />
            )}
          </button>
        </div>
      </header>

      {/* ── Warning Banner ────────────────────────── */}
      <div
        className={`chat-warning ${showWarning ? "chat-warning--visible" : ""}`}
      >
        <span className="chat-warning__dot" />
        <span className="chat-warning__text">
          ⚠️ تنبيه هام: يُمنع مشاركة أرقام الهواتف أو طلب التواصل خارج المنصة.
          أي تواصل خارجي يعرض الحساب للحظر النهائي.
        </span>
      </div>

      {/* ── Messages Area ─────────────────────────── */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="grow overflow-y-auto overflow-x-hidden p-4 space-y-4 chat-messages"
      >
        {/* Order Info Banner */}
        {orderData && chatData && (
          <div className="chat-order-banner animate-fade-up">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs opacity-80">طلب</p>
                <p className="font-bold text-sm">
                  {chatData.serviceTitle || orderData.serviceTitle || "خدمة"}
                </p>
              </div>
              <div className="text-left">
                <p className="text-xs opacity-80">المبلغ</p>
                <p className="font-bold text-lg">{orderData.amount} ريال</p>
              </div>
            </div>
          </div>
        )}

        {messages.length === 0 ? (
          <div className="chat-empty-state">
            <div className="chat-empty-state__icon">
              <Send className="text-primary/40" sx={{ fontSize: 32 }} />
            </div>
            <p className="text-foreground-muted font-semibold text-sm">
              لا توجد رسائل بعد
            </p>
            <p className="text-foreground-soft text-xs mt-1">
              ابدأ المحادثة الآن!
            </p>
          </div>
        ) : (
          groupedMessages.map((item) => {
            // Date separator
            if (item.type === "date") {
              return (
                <div key={item.id} className="chat-date-separator">
                  <span>{item.date}</span>
                </div>
              );
            }

            const msg = item.data;

            // System messages
            if (msg.senderId === "system" || msg.type === "system") {
              return <SystemMessage key={msg.id} msg={msg} />;
            }

            const isMe = msg.senderId === user?.uid;
            return (
              <div
                key={msg.id}
                className={`chat-bubble-row ${isMe ? "chat-bubble-row--sent" : "chat-bubble-row--received"}`}
              >
                <div
                  className={`chat-bubble ${isMe ? "chat-bubble--sent" : "chat-bubble--received"}`}
                >
                  {/* Media Content */}
                  <MessageAttachment
                    msg={msg}
                    chatId={chatId}
                    onLoad={onMediaLoad}
                    onImageClick={handleImageClick}
                  />

                  {/* Text Content */}
                  {msg.text && <p className="chat-bubble__text">{msg.text}</p>}
                  <span
                    className={`chat-bubble__time ${isMe ? "chat-bubble__time--sent" : ""}`}
                  >
                    {formatTime(msg.createdAt)}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ── Scroll to bottom FAB ──────────────────── */}
      <ScrollToBottomFab visible={isUserScrolling} onClick={scrollToBottom} />

      {/* ── Order Actions ─────────────────────────── */}
      {orderData &&
        (orderData.status === "in_progress" ||
          orderData.status === "paid" ||
          orderData.status === "awaiting_admin_review") &&
        showOrderActions && (
          <div className="px-4 pb-3 animate-fade-up">
            <ChatOrderActions
              order={orderData}
              chatId={chatId}
              currentUserId={user?.uid}
              onStatusChange={handleOrderStatusChange}
            />
          </div>
        )}

      {/* ── Completed Order Banner ────────────────── */}
      {orderData && orderData.status === "completed" && (
        <div className="px-4 pb-3">
          <div className="bg-success-soft border border-success-border/30 rounded-xl p-4 text-center">
            <div className="text-success font-bold flex items-center justify-center gap-2">
              <span>✅</span>
              تم اكتمال هذا الطلب بنجاح
            </div>
            <p className="text-sm text-success mt-1">تم تحويل المبلغ للبائع</p>
          </div>
          {/* Deferred Payment Reminder for buyer */}
          {(orderData.paymentType === "deferred_payment" ||
            orderData.type === "deferred_payment") &&
            orderData.deferredPaymentStatus === "pending" &&
            orderData.buyerId === user?.uid && (
              <div className="mt-2 bg-warning-soft border border-warning-border/30 rounded-xl p-4 text-center">
                <div className="text-warning font-bold flex items-center justify-center gap-2 mb-2">
                  <span>⏰</span>
                  مطلوب سداد مبلغ الخدمة
                </div>
                <p className="text-sm text-warning mb-3">
                  المبلغ المطلوب:{" "}
                  {Number(orderData.deferredAmount || orderData.amount).toFixed(
                    2,
                  )}{" "}
                  ريال
                </p>
                <button
                  onClick={() => navigate(`/deferred-payment/${orderData.id}`)}
                  className="px-6 py-2.5 bg-warning hover:opacity-90 text-white font-bold rounded-xl transition-opacity"
                >
                  اذهب للدفع
                </button>
              </div>
            )}
        </div>
      )}

      {/* ── Mandatory Rating Modal ────────────────── */}
      {showRatingModal && orderData && orderData.buyerId === user?.uid && (
        <RatingModal
          order={orderData}
          onSubmitted={() => {
            setShowRatingModal(false);
            if (handleOrderStatusChange) {
              handleOrderStatusChange();
            }
          }}
        />
      )}

      {/* ── Input Area ────────────────────────────── */}
      <div className="chat-input-area">
        {/* File Preview */}
        {selectedFiles.length > 0 && (
          <div className="chat-input-area__files">
            {selectedFiles.map((fileObj, index) => (
              <FilePreviewChip
                key={index}
                fileObj={fileObj}
                index={index}
                onRemove={handleRemoveFile}
              />
            ))}
          </div>
        )}

        <form onSubmit={handleSendMessage} className="chat-input-area__form">
          {isRecording ? (
            <VoiceRecorderUI
              recordingTime={formattedTime}
              onStop={handleStopRecording}
              onCancel={cancelRecording}
            />
          ) : (
            <>
              {/* Hidden Inputs */}
              <input
                type="file"
                ref={imageInputRef}
                className="hidden"
                multiple
                accept={ACCEPTED_TYPES.IMAGE.join(",")}
                onChange={onFileChange}
              />
              <input
                type="file"
                ref={videoInputRef}
                className="hidden"
                multiple
                accept={ACCEPTED_TYPES.VIDEO.join(",")}
                onChange={onFileChange}
              />
              <input
                type="file"
                ref={audioInputRef}
                className="hidden"
                multiple
                accept={ACCEPTED_TYPES.AUDIO.join(",")}
                onChange={onFileChange}
              />
              <input
                type="file"
                ref={docInputRef}
                className="hidden"
                multiple
                accept={[...ACCEPTED_TYPES.PDF, ...ACCEPTED_TYPES.DOC].join(
                  ",",
                )}
                onChange={onFileChange}
              />
              <input
                type="file"
                ref={zipInputRef}
                className="hidden"
                multiple
                accept={ACCEPTED_TYPES.ZIP.join(",")}
                onChange={onFileChange}
              />

              {/* Attachment Button & Floating Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAttachmentMenu((prev) => !prev)}
                  className={`chat-input-area__attach ${isUploading ? "opacity-40 cursor-not-allowed" : ""}`}
                  disabled={isUploading}
                  aria-label="إرفاق ملف"
                >
                  <AttachFile sx={{ fontSize: 22 }} />
                </button>

                {showAttachmentMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowAttachmentMenu(false)}
                    />
                    <div
                      className="absolute bottom-full mb-3 right-0 z-50 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 w-52 flex flex-col gap-1 animate-modal-in"
                      dir="rtl"
                    >
                      <button
                        type="button"
                        onClick={() => handleFileSelect("image")}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-main-soft/60 text-gray-700 hover:text-main text-sm font-medium transition-colors text-right w-full cursor-pointer"
                      >
                        <ImageIcon fontSize="small" className="text-main" />
                        <span>صورة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFileSelect("video")}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-main-soft/60 text-gray-700 hover:text-main text-sm font-medium transition-colors text-right w-full cursor-pointer"
                      >
                        <VideoFile fontSize="small" className="text-purple-500" />
                        <span>فيديو</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFileSelect("audio")}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-main-soft/60 text-gray-700 hover:text-main text-sm font-medium transition-colors text-right w-full cursor-pointer"
                      >
                        <AudioFile fontSize="small" className="text-amber-500" />
                        <span>صوت</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFileSelect("doc")}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-main-soft/60 text-gray-700 hover:text-main text-sm font-medium transition-colors text-right w-full cursor-pointer"
                      >
                        <Description fontSize="small" className="text-gray-500" />
                        <span>مستند (PDF/Word)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFileSelect("zip")}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-main-soft/60 text-gray-700 hover:text-main text-sm font-medium transition-colors text-right w-full cursor-pointer"
                      >
                        <FolderZip fontSize="small" className="text-yellow-600" />
                        <span>ملف مضغوط</span>
                      </button>
                    </div>
                  </>
                )}
              </div>

              <textarea
                ref={textareaRef}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                enterKeyHint="enter"
                placeholder="اكتب رسالتك..."
                className="chat-input-area__textarea"
                rows={1}
                disabled={isUploading}
                onInput={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height =
                    Math.min(e.target.scrollHeight, 120) + "px";
                }}
              />

              {newMessage.trim() || selectedFiles.length > 0 ? (
                <button
                  type="submit"
                  disabled={isUploading}
                  className={`chat-input-area__send ${isUploading ? "chat-input-area__send--disabled" : ""}`}
                  aria-label="إرسال"
                >
                  {isUploading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send sx={{ fontSize: 20 }} />
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="chat-input-area__mic"
                  aria-label="تسجيل صوتي"
                >
                  <Mic sx={{ fontSize: 22 }} />
                </button>
              )}
            </>
          )}
        </form>
      </div>

      <Lightbox
        isOpen={lightbox.isOpen}
        src={lightbox.src}
        alt={lightbox.alt}
        onClose={closeLightbox}
      />
    </div>
  );
};

export default ChatPage;
