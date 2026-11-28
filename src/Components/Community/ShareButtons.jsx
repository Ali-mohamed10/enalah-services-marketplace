import { useState } from "react";
import { Share as ShareIcon } from "@mui/icons-material";
import { FaWhatsapp, FaTwitter } from "react-icons/fa";
import { toast } from "react-toastify";

/**
 * ShareButtons Component
 * Provides a standardized way to share a post/link
 * 
 * @param {string} postLink - The full URL to share
 * @param {string} contentPreview - A short text to include in shares
 */
const ShareButtons = ({ postLink, contentPreview }) => {
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    if (sharing) return;

    const shareData = {
      title: "طلب خدمة في إنالة",
      text: contentPreview?.substring(0, 100),
      url: postLink,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if (err.name !== "AbortError") {
          copyToClipboard();
        }
      }
    } else {
      copyToClipboard();
    }
  };

  const copyToClipboard = () => {
    setSharing(true);
    navigator.clipboard
      .writeText(postLink)
      .then(() => {
        toast.success("تم نسخ الرابط بنجاح");
        setTimeout(() => setSharing(false), 2000);
      })
      .catch(() => {
        toast.error("فشل نسخ الرابط");
        setSharing(false);
      });
  };

  const shareOnWhatsApp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(
        (contentPreview?.substring(0, 100) || "") + " " + postLink
      )}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const shareOnTwitter = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        contentPreview?.substring(0, 100) || ""
      )}&url=${encodeURIComponent(postLink)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleShare}
        disabled={sharing}
        className="flex items-center gap-2 text-gray-500 hover:text-primary transition-all text-xs font-bold px-3 py-1.5 rounded-lg border border-transparent hover:border-primary/10 hover:bg-primary-soft disabled:opacity-50"
        title="مشاركة الرابط"
      >
        <ShareIcon fontSize="small" />
        <span className="hidden sm:inline">مشاركة</span>
      </button>

      <button
        onClick={shareOnWhatsApp}
        className="p-1.5 text-gray-400 hover:text-green-500 transition-colors"
        title="مشاركة عبر واتساب"
      >
        <FaWhatsapp />
      </button>

      <button
        onClick={shareOnTwitter}
        className="p-1.5 text-gray-400 hover:text-blue-400 transition-colors"
        title="مشاركة عبر تويتر"
      >
        <FaTwitter />
      </button>
    </div>
  );
};

export default ShareButtons;
