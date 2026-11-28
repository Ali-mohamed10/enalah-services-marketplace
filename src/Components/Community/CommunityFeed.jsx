import { useState, useEffect, useCallback, useRef, memo } from "react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabaseClient";
import {
  Send,
  AttachFile,
  Description as FileIcon,
  Close,
} from "@mui/icons-material";
import PostItemBase, { UserAvatar, ConfirmationModal } from "./PostItemBase";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  sendMissingServiceNotification,
  sendCommentNotification,
} from "../../utils/notificationUtils";
import { checkForbiddenContactInfo } from "../../utils/contentFilter";

const PAGE_SIZE = 10;

const collectionToKind = (collectionName) =>
  collectionName === "missingServices" ? "missing_service" : "community";

const mapPost = (row) => ({
  id: row.id,
  userId: row.author_id,
  authorId: row.author_id,
  fullName: row.metadata?.fullName || "",
  content: row.body || "",
  fileUrls: row.image_urls || [],
  createdAt: row.created_at,
  status: row.status,
  _kind: row.kind,
});

const mapComment = (row) => ({
  id: row.id,
  userId: row.author_id,
  fullName: row.metadata?.fullName || "",
  profileImageBase64: row.metadata?.profileImage || null,
  content: row.body || "",
  createdAt: row.created_at,
});

const PostItem = memo(
  ({ post, currentUser, collectionName, onConfirmDelete }) => {
    const { userData: loggedInUserData } = useAuth();
    const [comments, setComments] = useState([]);
    const [showComments, setShowComments] = useState(false);
    const [newComment, setNewComment] = useState("");
    const [loadingComments, setLoadingComments] = useState(false);
    const [commentCount, setCommentCount] = useState(0);

    useEffect(() => {
      let channel;
      setLoadingComments(true);

      const load = async () => {
        const { data, error } = await supabase
          .from("post_comments")
          .select("*")
          .eq("post_id", post.id)
          .order("created_at", { ascending: true });
        if (error) {
          console.error("Error fetching comments: ", error);
          setLoadingComments(false);
          return;
        }
        const commentsData = (data || []).map(mapComment);
        setComments(commentsData);
        setCommentCount(commentsData.length);
        setLoadingComments(false);
      };

      load();
      channel = supabase
        .channel(`post-comments:${post.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "post_comments",
            filter: `post_id=eq.${post.id}`,
          },
          () => load(),
        )
        .subscribe();

      return () => {
        if (channel) supabase.removeChannel(channel);
      };
    }, [post.id]);

    const handleToggleComments = () => {
      setShowComments(!showComments);
    };

    const handleAddComment = async (e) => {
      if (e) e.preventDefault();
      if (!newComment.trim()) return;

      const contactCheck = checkForbiddenContactInfo(newComment);
      if (contactCheck.isForbidden) {
        toast.error(contactCheck.reason, { autoClose: 7000 });
        return;
      }

      try {
        const fullName =
          loggedInUserData?.fullName || currentUser.displayName || "مستخدم";
        const commentData = {
          userId: currentUser.uid,
          fullName,
          content: newComment.trim(),
        };

        const { error } = await supabase.from("post_comments").insert({
          id: crypto.randomUUID(),
          post_id: post.id,
          author_id: currentUser.uid,
          body: newComment.trim(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;

        // Store display metadata via a lightweight update isn't available;
        // UI uses profiles elsewhere. Keep notification payload.
        if (collectionName === "missingServices") {
          sendCommentNotification(post, commentData).catch((err) =>
            console.error("Failed to send comment notification:", err),
          );
        }

        setNewComment("");
        if (!showComments) setShowComments(true);
        toast.success("تم إضافة التعليق بنجاح");
      } catch (error) {
        console.error("Error adding comment: ", error);
        toast.error("حدث خطأ أثناء إضافة التعليق");
      }
    };

    return (
      <PostItemBase
        post={{
          ...post,
          onDelete: async () => {
            const { error } = await supabase
              .from("posts")
              .delete()
              .eq("id", post.id);
            if (error) throw error;
            toast.success("تم حذف المنشور");
          },
        }}
        currentUser={currentUser}
        collectionName={collectionName}
        onConfirmDelete={onConfirmDelete}
        showComments={showComments}
        handleToggleComments={handleToggleComments}
        commentCount={commentCount}
        loadingComments={loadingComments}
        comments={comments}
        handleAddComment={handleAddComment}
        newComment={newComment}
        setNewComment={setNewComment}
      />
    );
  },
);

const LoadingSkeleton = () => (
  <div className="space-y-6">
    {[1, 2, 3].map((i) => (
      <div
        key={i}
        className="animate-pulse bg-white p-6 rounded-xl shadow-sm border border-gray-100"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
          <div className="space-y-2 flex-1">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="h-2 bg-gray-200 rounded w-1/6"></div>
          </div>
        </div>
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
        <div className="h-10 bg-gray-50 rounded-lg w-full"></div>
      </div>
    ))}
  </div>
);

const CommunityFeed = ({
  collectionName,
  allowFileUpload,
  placeholderText,
  pageTitle,
}) => {
  const { user, userData } = useAuth();
  const [searchParams] = useSearchParams();
  const initialSearchQuery = searchParams.get("q") || searchParams.get("query") || "";
  const [posts, setPosts] = useState([]);
  const [newPostContent, setNewPostContent] = useState(() => {
    return initialSearchQuery.trim() ? `أحتاج إلى خدمة: ${initialSearchQuery.trim()}` : "";
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pageOffset, setPageOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const fileInputRef = useRef(null);
  const kind = collectionToKind(collectionName);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalConfig, setModalConfig] = useState({
    title: "",
    message: "",
    onConfirm: null,
  });

  const openConfirmModal = useCallback((title, message, onConfirm) => {
    setModalConfig({ title, message, onConfirm });
    setModalOpen(true);
  }, []);

  const closeConfirmModal = () => {
    setModalOpen(false);
    setTimeout(
      () => setModalConfig({ title: "", message: "", onConfirm: null }),
      300,
    );
  };

  const loadPosts = useCallback(
    async (from = 0, append = false) => {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("kind", kind)
        .order("created_at", { ascending: false })
        .range(from, from + PAGE_SIZE - 1);

      if (error) {
        console.error(error);
        setLoading(false);
        return;
      }

      const mapped = (data || []).map(mapPost);
      setPosts((prev) => (append ? [...prev, ...mapped] : mapped));
      setPageOffset(from + mapped.length);
      setHasMore(mapped.length === PAGE_SIZE);
      setLoading(false);
    },
    [kind],
  );

  useEffect(() => {
    setLoading(true);
    setPageOffset(0);
    loadPosts(0, false);

    const channel = supabase
      .channel(`posts-feed:${kind}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "posts",
          filter: `kind=eq.${kind}`,
        },
        () => loadPosts(0, false),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [kind, loadPosts]);

  const fetchMorePosts = async () => {
    if (!hasMore || loading) return;
    await loadPosts(pageOffset, true);
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    if (selectedFiles.length + files.length > 5) {
      toast.error("يمكنك اختيار 5 ملفات كحد أقصى");
      return;
    }

    const newPreviews = [];
    const newFilesArray = [];

    for (const file of files) {
      const isImage = file.type.startsWith("image/");
      const limitSize = isImage ? 5 * 1024 * 1024 : 750 * 1024;

      if (file.size > limitSize) {
        toast.error(`${file.name}: حجم الملف كبير جداً`);
        continue;
      }

      let processedFile = file;
      if (isImage) {
        try {
          const { compressImage } = await import("../../utils/imageCompression");
          processedFile = await compressImage(file, 0.5, 800);
        } catch (err) {
          console.warn("Failed to compress image, using original file", err);
          processedFile = file;
        }
      }

      newFilesArray.push(processedFile);
      newPreviews.push(URL.createObjectURL(processedFile));
    }

    setSelectedFiles((prev) => [...prev, ...newFilesArray]);
    setFilePreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newPostContent.trim()) return;

    const contactCheck = checkForbiddenContactInfo(newPostContent);
    if (contactCheck.isForbidden) {
      toast.error(contactCheck.reason, { autoClose: 7000 });
      return;
    }

    setIsSubmitting(true);
    try {
      const postId = crypto.randomUUID();
      const uploadedUrls = [];

      if (selectedFiles.length > 0) {
        const { uploadFile } = await import("../../services/storageService");
        for (let i = 0; i < selectedFiles.length; i++) {
          const file = selectedFiles[i];
          const extension = file.name.substring(file.name.lastIndexOf("."));
          const path = `community/${postId}/file_${i}_${Date.now()}${extension}`;
          const downloadUrl = await uploadFile(file, path);
          uploadedUrls.push(downloadUrl);
        }
      }

      const fullName = userData?.fullName || user.displayName || "مستخدم";
      const { error } = await supabase.from("posts").insert({
        id: postId,
        kind,
        author_id: user.uid,
        body: newPostContent.trim(),
        image_urls: uploadedUrls,
        status: "published",
        metadata: {
          fullName,
          profileImage:
            userData?.profileImageUrl ||
            userData?.profileImageBase64 ||
            user.photoURL ||
            null,
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;

      if (collectionName === "missingServices") {
        sendMissingServiceNotification({
          content: newPostContent.trim(),
          fullName,
          userId: user.uid,
        })
          .then((result) => {
            if (result.success && result.sentCount > 0) {
              toast.info(
                `تم إرسال تنبيه بالطلب لـ ${result.sentCount} بائع بنجاح`,
              );
            }
          })
          .catch((err) => console.error("Email notification error:", err));
      }

      setNewPostContent("");
      setSelectedFiles([]);
      setFilePreviews([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success(
        collectionName === "missingServices"
          ? "تم نشر طلبك بنجاح! ستصلك تنبيهات فور تقديم الخبراء لعروضهم."
          : "تم النشر بنجاح"
      );
    } catch (error) {
      console.error("Error creating post: ", error);
      toast.error("حدث خطأ أثناء النشر.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 pb-20 font-sans">
      <ConfirmationModal
        isOpen={modalOpen}
        onClose={closeConfirmModal}
        title={modalConfig.title}
        message={modalConfig.message}
        onConfirm={modalConfig.onConfirm}
      />

      <div className="text-center mb-10">
        <h1 className="text-3xl md:text-4xl font-extrabold mb-3 bg-linear-to-l from-primary to-primary-muted bg-clip-text text-transparent inline-block animate-fade-up">
          {pageTitle}
        </h1>
        <p className="text-gray-500 text-base md:text-lg max-w-xl mx-auto leading-relaxed">
          {collectionName === "communityPosts"
            ? "شارك أفكارك وتناقش مع الآخرين في مجتمع متفاعل"
            : "لم تجد الخدمة التي تبحث عنها؟ اطرح تفاصيل احتياجك المخصص هنا لتصلك عروض أسعار منافسة ومباشرة من نخبة المستقلين والخبراء بضمان إنالة المالي."}
        </p>
      </div>

      {user ? (
        <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow p-6 mb-10 border border-gray-100 ring-1 ring-black/5">
          <div className="mb-4 bg-amber-50 border border-amber-200/80 rounded-xl p-3 text-xs font-bold text-amber-900 flex items-center gap-2">
            <span>
              ⚠️ تنبيه: يُمنع مشاركة أرقام الهواتف أو طلب التواصل خارج المنصة.
              أي مخالفة تعرض الحساب للحظر النهائي.
            </span>
          </div>
          <div className="flex gap-4">
            <div className="hidden sm:block">
              <UserAvatar
                userId={user.uid}
                className="w-12 h-12 ring-2 ring-primary-soft p-0.5"
              />
            </div>
            <div className="flex-1">
              <form onSubmit={handleCreatePost}>
                <div className="relative group">
                  <textarea
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    placeholder={placeholderText || "بم تفكر؟"}
                    maxLength={1000}
                    className="w-full p-4 text-gray-700 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary min-h-[140px] resize-none transition-all text-base font-sans"
                  />
                  <div className="absolute bottom-4 right-4 flex items-center gap-1 opacity-100 transition-opacity">
                    <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-gray-100 text-gray-500">
                      {newPostContent.length}/1000
                    </span>
                  </div>
                </div>

                {filePreviews.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {filePreviews.map((preview, idx) => (
                      <div key={idx} className="relative group animate-fade-in">
                        {selectedFiles[idx]?.type?.startsWith("image/") ? (
                          <img
                            src={preview}
                            className="w-16 h-16 object-cover rounded-lg border border-gray-200 shadow-xs"
                            alt="Preview"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gray-50 border border-dashed border-gray-200 rounded-lg flex items-center justify-center text-blue-500">
                            <FileIcon fontSize="small" />
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="absolute -top-1.5 -left-1.5 bg-red-500 text-white rounded-full p-0.5 shadow-sm hover:bg-red-600 transition-colors z-10"
                        >
                          <Close style={{ fontSize: 12 }} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-between items-center mt-5">
                  <div className="flex items-center gap-2">
                    {allowFileUpload && (
                      <>
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleFileChange}
                          className="hidden"
                          multiple
                          accept="image/*,.pdf,.doc,.docx"
                        />
                        <button
                          type="button"
                          disabled={selectedFiles.length >= 5}
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center gap-2 text-gray-500 hover:text-primary hover:bg-primary-soft px-4 py-2 rounded-xl transition-all text-sm font-medium border border-transparent hover:border-primary/10 disabled:opacity-50"
                        >
                          <AttachFile fontSize="small" className="-rotate-45" />
                          <span>إرفاق ملفات (اختياري)</span>
                        </button>
                      </>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!newPostContent.trim() || isSubmitting}
                    className="relative overflow-hidden group bg-primary text-white px-10 py-2.5 rounded-xl hover:bg-primary-muted active:scale-95 transition-all disabled:bg-gray-100 disabled:text-gray-400 font-bold shadow-md shadow-primary/20 flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>نشر</span>
                        <Send fontSize="small" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-linear-to-br from-primary to-primary-muted rounded-3xl p-8 mb-10 text-center shadow-xl shadow-primary/20 relative overflow-hidden animate-fade-up">
          <div className="relative z-10">
            <p className="text-white font-bold text-xl mb-4">
              انضم إلينا للمشاركة!
            </p>
            <Link
              to="/auth/signin"
              className="inline-block bg-white text-primary px-10 py-3 rounded-2xl font-extrabold shadow-lg hover:shadow-2xl hover:scale-105 active:scale-95 transition-all"
            >
              تسجيل الدخول للمشاركة
            </Link>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton />
      ) : posts.length > 0 ? (
        <div className="space-y-6">
          {posts.map((post) => (
            <PostItem
              key={post.id}
              post={post}
              currentUser={user}
              collectionName={collectionName}
              onConfirmDelete={openConfirmModal}
            />
          ))}

          {hasMore && (
            <div className="text-center pt-4">
              <button
                onClick={fetchMorePosts}
                className="text-primary font-bold hover:underline py-2 px-6 rounded-xl hover:bg-primary-soft transition-colors"
                disabled={loading}
              >
                شاهد المزيد
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-gray-100 shadow-sm text-gray-400 italic">
          لا توجد منشورات حالياً في هذا القسم.
        </div>
      )}
    </div>
  );
};

export default memo(CommunityFeed);
