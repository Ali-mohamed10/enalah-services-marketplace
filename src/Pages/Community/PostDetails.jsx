import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import { toast } from "react-toastify";
import { ConfirmationModal } from "../../Components/Community/PostItemBase";
import { sendCommentNotification } from "../../utils/notificationUtils";
import SEO from "../../Components/SEO/SEO";
import { checkForbiddenContactInfo } from "../../utils/contentFilter";
import { ArrowForward, WarningAmber } from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import Loader from "../../Components/Loader";
import PostItemBase from "../../Components/Community/PostItemBase";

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
  _collection:
    row.kind === "missing_service" ? "missingServices" : "communityPosts",
});

const mapComment = (row) => ({
  id: row.id,
  userId: row.author_id,
  fullName: row.metadata?.fullName || "",
  profileImageBase64: row.metadata?.profileImage || null,
  content: row.body || "",
  createdAt: row.created_at,
});

const PostDetails = ({ type: typeProp }) => {
  const { postId, type: typeParam } = useParams();
  const type = typeProp || typeParam;
  const expectedKind =
    type === "community" ? "community" : "missing_service";
  const navigate = useNavigate();
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentCount, setCommentCount] = useState(0);
  const { userData: loggedInUserData } = useAuth();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalConfig, setModalConfig] = useState({
    title: "",
    message: "",
    onConfirm: null,
  });

  const openConfirmModal = (title, message, onConfirm) => {
    setModalConfig({ title, message, onConfirm });
    setModalOpen(true);
  };

  const closeConfirmModal = () => {
    setModalOpen(false);
    setTimeout(
      () => setModalConfig({ title: "", message: "", onConfirm: null }),
      300,
    );
  };

  useEffect(() => {
    if (!postId) return;

    const fetchPost = async () => {
      setLoading(true);
      try {
        const { data, error: fetchError } = await supabase
          .from("posts")
          .select("*")
          .eq("id", postId)
          .maybeSingle();

        if (fetchError) throw fetchError;

        if (data && (!type || data.kind === expectedKind || !typeProp)) {
          setPost(mapPost(data));
        } else if (data) {
          setPost(mapPost(data));
        } else {
          setError("الموضوع غير موجود أو تم حذفه.");
        }
      } catch (err) {
        console.error("Error fetching post:", err);
        setError("حدث خطأ أثناء تحميل البيانات.");
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [postId, expectedKind, type, typeProp]);

  useEffect(() => {
    if (!post?.id) return;

    let channel;
    setLoadingComments(true);

    const load = async () => {
      const { data, error: commentsError } = await supabase
        .from("post_comments")
        .select("*")
        .eq("post_id", post.id)
        .order("created_at", { ascending: true });
      if (commentsError) {
        console.error("Error fetching comments: ", commentsError);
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
      .channel(`post-details-comments:${post.id}`)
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
  }, [post?.id]);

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
      const commentData = {
        userId: user.uid,
        fullName: loggedInUserData?.fullName || user.displayName || "مستخدم",
        profileImageBase64:
          loggedInUserData?.profileImageBase64 ||
          loggedInUserData?.profilePicture ||
          user.photoURL ||
          null,
        content: newComment.trim(),
      };

      const { error: insertError } = await supabase.from("post_comments").insert({
        id: crypto.randomUUID(),
        post_id: post.id,
        author_id: user.uid,
        body: newComment.trim(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (insertError) throw insertError;

      if (post._collection === "missingServices") {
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

  if (loading) {
    return (
      <>
        <SEO
          title="جاري تحميل المنشور | مجتمع إنالة"
          description="عرض منشور من مجتمع إنالة."
          canonicalUrl={`/${type}/${postId}`}
          noIndex={true}
        />
        <Loader />
      </>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center">
        <SEO
          title="المنشور غير متاح | مجتمع إنالة"
          description="هذا المنشور غير متاح حالياً في مجتمع إنالة."
          noIndex={true}
        />
        <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
          <WarningAmber style={{ fontSize: 40 }} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{error}</h2>
        <Link
          to="/missing-services"
          className="text-primary font-bold hover:underline flex items-center gap-2"
        >
          <ArrowForward fontSize="small" />
          العودة للخدمات غير الموجودة
        </Link>
      </div>
    );
  }

  const postKeywords = [
    type === "missing-services" ? "طلب خدمة" : "منشور مجتمع",
    post.fullName || post.username || "",
    "مجتمع إنالة",
    "استشارات إدارية",
    "السعودية",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="max-w-3xl mx-auto px-4 py-8" dir="rtl">
      <SEO
        title={
          (post.content || "").trim().split(/\n/)[0].slice(0, 60) ||
          (type === "missing-services" ? "طلب خدمة" : "منشور مجتمع") +
            " | مجتمع إنالة"
        }
        description={(post.content || "").trim().slice(0, 160)}
        canonicalUrl={`/${type}/${postId}`}
        keywords={postKeywords}
      />

      <button
        type="button"
        onClick={() =>
          navigate(
            post._collection === "missingServices"
              ? "/missing-services"
              : "/community",
          )
        }
        className="mb-6 flex items-center gap-2 text-gray-500 hover:text-primary transition-colors font-bold"
      >
        <ArrowForward fontSize="small" />
        العودة
      </button>

      <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 text-right leading-snug">
        {(post.content || "").trim().split(/\n/)[0].slice(0, 110) ||
          (type === "missing-services" ? "طلب خدمة" : "منشور مجتمع إنالة")}
      </h1>

      <PostItemBase
        post={{
          ...post,
          onDelete: async () => {
            const { error: deleteError } = await supabase
              .from("posts")
              .delete()
              .eq("id", post.id);
            if (deleteError) throw deleteError;
            toast.success("تم حذف المنشور");
            navigate(
              post._collection === "missingServices"
                ? "/missing-services"
                : "/community",
            );
          },
        }}
        currentUser={user}
        collectionName={post._collection}
        onConfirmDelete={openConfirmModal}
        showComments={showComments}
        handleToggleComments={handleToggleComments}
        commentCount={commentCount}
        loadingComments={loadingComments}
        comments={comments}
        handleAddComment={handleAddComment}
        newComment={newComment}
        setNewComment={setNewComment}
      />

      <ConfirmationModal
        isOpen={modalOpen}
        onClose={closeConfirmModal}
        title={modalConfig.title}
        message={modalConfig.message}
        onConfirm={modalConfig.onConfirm}
      />

      <div className="mt-8 text-center p-6 bg-gray-50 rounded-2xl border border-gray-100 italic text-gray-500 text-sm">
        تصفح مزيد من{" "}
        {post._collection === "missingServices" ? "الطلبات" : "المنشورات"} في{" "}
        <Link
          to={
            post._collection === "missingServices"
              ? "/missing-services"
              : "/community"
          }
          className="text-primary font-bold hover:underline"
        >
          صفحة{" "}
          {post._collection === "missingServices" ? "الطلبات" : "الديوانية"}{" "}
          الرئيسية.
        </Link>
      </div>
    </div>
  );
};

export default PostDetails;
