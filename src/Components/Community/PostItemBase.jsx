import React, { memo, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Delete,
  Edit,
  Comment as CommentIcon,
  ExpandMore,
  ExpandLess,
  Image as ImageIcon,
  Description as FileIcon,
  Person,
  Send,
  WarningAmber,
} from "@mui/icons-material";
import { supabase } from "../../lib/supabaseClient";
import { profileFromDb } from "../../services/profileMapper";
import { toast } from "react-toastify";
import { isAdmin } from "../../utils/adminUtils";
import adminLogo from "../../assets/imgs/admin-logo.webp";
import ShareButtons from "./ShareButtons";
import { checkForbiddenContactInfo } from "../../utils/contentFilter";
import { formatRelativeTime } from "../../utils/dateUtils";

// --- Components ---

// Confirmation Modal Component
export const ConfirmationModal = memo(
  ({ isOpen, onClose, onConfirm, title, message }) => {
    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
        <div
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
        />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden z-20 animate-modal-in">
          <div className="p-6 text-center">
            <div className="w-16 h-16 bg-danger-soft rounded-full flex items-center justify-center mx-auto mb-4 text-danger ring-4 ring-danger-soft">
              <WarningAmber style={{ fontSize: 32 }} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
            <p className="text-gray-500 mb-8 text-sm leading-relaxed px-2">
              {message}
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 hover:border-gray-300 transition-all flex-1"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className="px-5 py-2.5 rounded-xl bg-danger text-white font-medium hover:bg-danger-border active:brightness-90 transition-all shadow-md shadow-danger/20 flex-1"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  },
);

// --- Internal Utils & Caching ---
const profileCache = new Map();
const profileSubscribers = new Map();

export const useUserProfile = (userId) => {
  const [profile, setProfile] = useState(profileCache.get(userId) || null);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      return;
    }

    if (!profileSubscribers.has(userId)) {
      const callbacks = new Set();
      const load = async () => {
        const { data: row } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .maybeSingle();
        const data = profileFromDb(row);
        profileCache.set(userId, data);
        callbacks.forEach((cb) => cb(data));
      };
      load();
      const channel = supabase
        .channel(`post-profile:${userId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "profiles",
            filter: `id=eq.${userId}`,
          },
          (payload) => {
            const data = profileFromDb(payload.new);
            profileCache.set(userId, data);
            callbacks.forEach((cb) => cb(data));
          },
        )
        .subscribe();
      const unsubscribe = () => supabase.removeChannel(channel);
      profileSubscribers.set(userId, { unsubscribe, callbacks });
    }

    const { callbacks } = profileSubscribers.get(userId);
    const updateState = (data) => setProfile(data);
    callbacks.add(updateState);

    const cachedData = profileCache.get(userId);
    if (cachedData && profile !== cachedData) {
      setProfile(cachedData);
    }

    return () => {
      callbacks.delete(updateState);
      if (callbacks.size === 0) {
        const subscriber = profileSubscribers.get(userId);
        if (subscriber) {
          subscriber.unsubscribe();
          profileSubscribers.delete(userId);
        }
      }
    };
  }, [userId]);

  return profile;
};

const formatTime = (timestamp) => {
  return formatRelativeTime(timestamp, "");
};

export const UserAvatar = memo(
  ({
    userId,
    profile: passedProfile,
    fallbackName,
    fallbackImage,
    className = "w-10 h-10",
  }) => {
    const hookProfile = useUserProfile(!passedProfile ? userId : null);
    const profile = passedProfile || hookProfile;
    const name = profile?.fullName || fallbackName || "User";
    const imageSrc =
      profile?.profileImageUrl ||
      profile?.profileImageBase64 ||
      profile?.profilePicture ||
      fallbackImage;
    const username = profile?.username;

    const content = (
      <div
        className={`rounded-full flex items-center justify-center overflow-hidden shrink-0 ${className} ${
          !imageSrc ? "bg-primary-soft text-primary" : "bg-gray-200"
        }`}
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={name}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <Person fontSize="small" />
        )}
      </div>
    );

    if (username) {
      return (
        <Link
          to={`/user/${username}`}
          className="hover:opacity-80 transition-opacity"
        >
          {content}
        </Link>
      );
    }

    return content;
  },
);

export const CommentItem = memo(
  ({ comment, currentUser, onConfirmDelete }) => {
    const authorId = comment.authorId || comment.userId;
    const profile = useUserProfile(authorId);
    const authorName =
      profile?.fullName || comment.authorName || comment.fullName || "مستخدم";
    const username = profile?.username || comment.username;

    const requestDelete = () => {
      onConfirmDelete(
        "حذف التعليق",
        "هل أنت متأكد من أنك تريد حذف هذا التعليق؟ لا يمكن التراجع عن هذا الإجراء.",
        async () => {
          try {
            const { error } = await supabase
              .from("post_comments")
              .delete()
              .eq("id", comment.id);
            if (error) throw error;
            toast.success("تم حذف التعليق");
          } catch (error) {
            console.error("Error deleting comment: ", error);
            toast.error("حدث خطأ أثناء حذف التعليق");
          }
        },
      );
    };

    return (
      <div className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm flex gap-3 group">
        <UserAvatar
          userId={authorId}
          profile={profile}
          fallbackName={authorName}
          fallbackImage={comment.profileImageBase64}
          className="w-8 h-8"
        />
        <div className="flex-1">
          <div className="flex justify-between items-start">
            <div>
              {username ? (
                <Link
                  to={`/user/${username}`}
                  className="font-semibold text-gray-900 text-sm flex items-center gap-1 hover:text-primary hover:underline"
                >
                  {authorName}
                  {isAdmin(profile) && (
                    <img
                      src={adminLogo}
                      alt="Admin"
                      className="w-4 h-4 object-contain"
                      title="مسؤول النظام"
                      loading="lazy"
                    />
                  )}
                </Link>
              ) : (
                <span className="font-semibold text-gray-900 text-sm flex items-center gap-1">
                  {authorName}
                  {isAdmin(profile) && (
                    <img
                      src={adminLogo}
                      alt="Admin"
                      className="w-4 h-4 object-contain"
                      title="مسؤول النظام"
                      loading="lazy"
                    />
                  )}
                </span>
              )}
              <span className="text-[10px] text-gray-400 block mt-0.5">
                {formatTime(comment.createdAt)}
              </span>
            </div>
            {currentUser &&
              (currentUser.uid === authorId || isAdmin(currentUser)) &&
              onConfirmDelete && (
                <button
                  onClick={requestDelete}
                  className="text-gray-300 hover:text-danger p-1.5 rounded-md hover:bg-danger-soft transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                  title="حذف التعليق"
                >
                  <Delete style={{ fontSize: 16 }} />
                </button>
              )}
          </div>
          <p className="text-gray-700 text-sm mt-1 whitespace-pre-wrap leading-relaxed">
            {comment.content}
          </p>
        </div>
      </div>
    );
  },
);

const PostItemBase = ({
  post,
  currentUser,
  collectionName,
  onConfirmDelete,
  showComments,
  handleToggleComments,
  commentCount,
  loadingComments,
  comments,
  handleAddComment,
  newComment,
  setNewComment,
  maxLines,
  className,
}) => {
  const authorId = post.authorId || post.userId;
  const postAuthorProfile = useUserProfile(authorId);
  const postAuthorName =
    postAuthorProfile?.fullName || post.authorName || post.fullName || "مستخدم";
  const postAuthorUsername = postAuthorProfile?.username || post.username;
  const postType =
    collectionName === "communityPosts" ? "community" : "missing-services";
  const postLink = `${window.location.origin}/${postType}/${post.id}`;
  const navigate = useNavigate();

  const handleCardClick = (e) => {
    // Avoid triggering navigation if the user clicks a button, a link, or an interactive element
    const isInteractive = e.target.closest(
      "button, a, input, textarea, select",
    );
    if (!isInteractive && !isEditing) {
      if (window.location.pathname === `/${postType}/${post.id}`) return;
      navigate(`/${postType}/${post.id}`);
    }
  };

  const requestDeletePost = () => {
    onConfirmDelete(
      "حذف المنشور",
      "هل أنت متأكد من أنك تريد حذف هذا المنشور وجميع الردود المتعلقة به؟",
      async () => {
        // Actual delete logic is handled in CommunityFeed usually,
        // but here it's just a refactor to a component.
        // We'll assume the prop handle the actual execution.
        await post.onDelete?.();
      },
    );
  };

  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(post.content || "");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  useEffect(() => {
    setEditedContent(post.content || "");
  }, [post.content]);

  const handleSaveEdit = async () => {
    if (!editedContent.trim()) return;

    const filterCheck = checkForbiddenContactInfo(editedContent);
    if (filterCheck.isForbidden) {
      toast.error(filterCheck.reason, { autoClose: 7000 });
      return;
    }

    setIsSavingEdit(true);
    try {
      const { error } = await supabase
        .from("posts")
        .update({
          body: editedContent.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", post.id);
      if (error) throw error;
      post.content = editedContent.trim();
      toast.success("تم تحديث المنشور بنجاح");
      setIsEditing(false);
    } catch (err) {
      console.error("Error updating post:", err);
      toast.error("حدث خطأ أثناء حفظ التعديل");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const isImageFile = (url) => {
    if (!url) return false;
    return (
      url.match(/\.(jpeg|jpg|gif|png|webp)/i) != null ||
      url.startsWith("data:image/")
    );
  };

  return (
    <div
      className={`bg-white rounded-2xl shadow-sm border border-gray-100 transition-shadow duration-300 flex flex-col animate-fade-up ${className ? className : "py-6 px-4 mb-6 hover:shadow-md"}`}
    >
      <div
        onClick={handleCardClick}
        className="flex-1 flex flex-col cursor-pointer hover:bg-gray-50/10 transition-colors duration-200"
      >
        {/* Post Header */}
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center gap-3">
            <UserAvatar
              userId={authorId}
              profile={postAuthorProfile}
              fallbackName={postAuthorName}
              fallbackImage={post.profileImageBase64}
            />
            <div>
              <div className="flex items-center flex-wrap gap-2">
                {postAuthorUsername ? (
                  <Link
                    to={`/user/${postAuthorUsername}`}
                    className="font-bold text-gray-900 text-base flex items-center gap-1 hover:text-primary hover:underline"
                  >
                    {postAuthorName}
                    {isAdmin(postAuthorProfile) && (
                      <img
                        src={adminLogo}
                        alt="Admin"
                        className="w-5 h-5 object-contain"
                        title="مسؤول النظام"
                        loading="lazy"
                      />
                    )}
                  </Link>
                ) : (
                  <h3 className="font-bold text-gray-900 text-base flex items-center gap-1">
                    {postAuthorName}
                    {isAdmin(postAuthorProfile) && (
                      <img
                        src={adminLogo}
                        alt="Admin"
                        className="w-5 h-5 object-contain"
                        title="مسؤول النظام"
                        loading="lazy"
                      />
                    )}
                  </h3>
                )}
                {collectionName === "missingServices" && (
                  <span className="bg-accent-soft text-accent text-[10px] font-bold px-2 py-0.5 rounded-full border border-accent/20">
                    طلب خدمة
                  </span>
                )}
              </div>
              <span className="text-xs text-gray-500 font-medium block mt-0.5">
                {formatTime(post.createdAt)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {currentUser &&
              (currentUser.uid === authorId || isAdmin(currentUser)) && (
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="text-gray-400 hover:text-primary p-2 rounded-full hover:bg-primary-soft transition-colors"
                  title="تعديل المنشور"
                >
                  <Edit fontSize="small" />
                </button>
              )}

            {currentUser &&
              (currentUser.uid === authorId || isAdmin(currentUser)) &&
              onConfirmDelete && (
                <button
                  onClick={requestDeletePost}
                  className="text-gray-300 hover:text-danger p-2 rounded-full hover:bg-danger-soft transition-colors"
                  title="حذف المنشور"
                >
                  <Delete fontSize="small" />
                </button>
              )}
          </div>
        </div>

        {/* Post Content */}
        {isEditing ? (
          <div className="mb-4 flex-1 space-y-2">
            <textarea
              value={editedContent}
              onChange={(e) => setEditedContent(e.target.value)}
              className="w-full p-3 text-sm text-gray-800 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[100px] resize-y leading-relaxed font-sans"
              placeholder="تعديل المنشور..."
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditedContent(post.content || "");
                }}
                disabled={isSavingEdit}
                className="px-4 py-1.5 rounded-xl border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSavingEdit || !editedContent.trim()}
                className="px-5 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-muted transition-colors disabled:opacity-50 flex items-center gap-1 shadow-xs"
              >
                {isSavingEdit ? "جاري الحفظ..." : "حفظ التعديل"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-3 flex-1">
            <p
              className={`text-gray-800 leading-relaxed text-[15px] break-words whitespace-pre-wrap ${
                maxLines === 1
                  ? "line-clamp-1"
                  : maxLines === 2
                    ? "line-clamp-2"
                    : maxLines === 3
                      ? "line-clamp-3"
                      : maxLines === 4
                        ? "line-clamp-4"
                        : maxLines === 5
                          ? "line-clamp-5"
                          : ""
              }`}
            >
              {post.content}
            </p>
            {post.updatedAt && (
              <span className="text-[10px] text-gray-400 mt-1 block">
                (مُعدَّل)
              </span>
            )}
          </div>
        )}

        {/* File Attachments Grouped */}
        {(post.fileUrls && post.fileUrls.length > 0) || post.fileUrl ? (
          <div className="mb-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100 font-sans">
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-10 h-10 bg-primary-soft text-primary rounded-lg flex items-center justify-center">
                  {isImageFile(
                    post.fileUrls ? post.fileUrls[0] : post.fileUrl,
                  ) ? (
                    <ImageIcon />
                  ) : (
                    <FileIcon />
                  )}
                </div>
                <div className="text-sm">
                  <p className="text-gray-700 font-bold">
                    {post.fileUrls && post.fileUrls.length > 1
                      ? isImageFile(post.fileUrls[0])
                        ? "صور مرفقة"
                        : "ملفات مرفقة"
                      : isImageFile(
                            post.fileUrls ? post.fileUrls[0] : post.fileUrl,
                          )
                        ? "صورة مرفقة"
                        : "ملف مرفق"}
                  </p>
                  <p className="text-gray-400 text-[10px]">
                    {post.fileUrls && post.fileUrls.length > 1
                      ? `يوجد ${post.fileUrls.length} مرفقات`
                      : "عرض المرفق لرؤية التفاصيل"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  const urls = post.fileUrls || [post.fileUrl];
                  urls.filter(Boolean).forEach((url, i) => {
                    const link = document.createElement("a");
                    link.href = url;
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                    link.download = `file-${i + 1}`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  });
                }}
                className="bg-white text-gray-700 px-5 py-2 rounded-lg border border-gray-200 text-xs font-bold hover:bg-primary-soft hover:text-primary hover:border-primary/20 transition-all flex items-center gap-2"
              >
                {post.fileUrls && post.fileUrls.length > 1
                  ? isImageFile(post.fileUrls[0])
                    ? "عرض الصور"
                    : "تحميل الكل"
                  : isImageFile(post.fileUrls ? post.fileUrls[0] : post.fileUrl)
                    ? "عرض الصورة"
                    : "تحميل"}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Footer / Toggle Comments & Share */}
      <div className="border-t border-gray-100 pt-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          {handleToggleComments ? (
            <button
              onClick={handleToggleComments}
              className="flex items-center gap-2 text-gray-600 hover:text-primary transition-colors text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-gray-50 active:bg-gray-100"
            >
              <CommentIcon fontSize="small" />
              <span>{showComments ? "إخفاء الردود" : "عرض الردود"}</span>
              <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-[10px] group-hover:bg-primary-soft group-hover:text-primary">
                {commentCount}
              </span>
              {showComments ? (
                <ExpandLess fontSize="small" />
              ) : (
                <ExpandMore fontSize="small" />
              )}
            </button>
          ) : (
            <Link
              to={`/${postType}/${post.id}`}
              className="flex items-center gap-2 text-gray-600 hover:text-primary hover:bg-primary-soft px-3 py-1.5 rounded-lg transition-all text-sm font-medium"
            >
              <CommentIcon fontSize="small" />
              <span>الردود ({commentCount || 0})</span>
            </Link>
          )}
        </div>

        <ShareButtons postLink={postLink} contentPreview={post.content} />
      </div>

      {/* Optional Comments Section */}
      {showComments && handleAddComment && (
        <div className="overflow-hidden animate-fade-in">
          {/* Comments UI passed specifically for CommunityFeed */}
          <div className="mt-4 pt-4 border-t border-gray-100 bg-gray-50 rounded-xl p-4">
            <div className="space-y-3 mb-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
              {loadingComments ? (
                <div className="text-center py-4 text-gray-400 text-sm">
                  جاري تحميل التعليقات...
                </div>
              ) : comments && comments.length > 0 ? (
                comments.map((comment) => (
                  <React.Fragment key={comment.id}>
                    {CommentItem && (
                      <CommentItem
                        comment={comment}
                        currentUser={currentUser}
                        postId={post.id}
                        collectionName={collectionName}
                        onConfirmDelete={onConfirmDelete}
                      />
                    )}
                  </React.Fragment>
                ))
              ) : (
                <p className="text-center py-4 text-gray-500 text-sm italic">
                  لا توجد تعليقات حتى الآن. كن أول من يعلق!
                </p>
              )}
            </div>

            {currentUser ? (
              <div className="flex gap-2 items-end">
                <div className="flex-1 relative">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="أكتب تعليقاً..."
                    className="w-full p-3 pl-10 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 min-h-[45px] max-h-[100px] resize-y bg-white text-gray-800"
                    rows={1}
                  />
                  <button
                    type="button"
                    onClick={handleAddComment}
                    disabled={!newComment.trim()}
                    className="absolute left-2 bottom-2 text-primary hover:text-primary-muted disabled:text-gray-300 transition-colors bg-white rounded-full p-1"
                  >
                    <Send fontSize="small" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-center text-gray-500 mt-2 bg-white p-2 rounded border border-gray-200 font-sans">
                يرجى{" "}
                <Link
                  to="/auth/signin"
                  className="text-primary hover:underline font-bold"
                >
                  تسجيل الدخول
                </Link>{" "}
                للمشاركة في النقاش.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default memo(PostItemBase);
