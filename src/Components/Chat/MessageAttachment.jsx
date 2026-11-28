import React, { useState } from "react";
import {
  PictureAsPdf,
  Description,
  FolderZip,
  CloudDownload,
  Image as ImageIcon,
  Videocam,
  Audiotrack,
  PlayArrow,
} from "@mui/icons-material";
import { chatService } from "../../services/chatService";
import { toast } from "react-toastify";

const MessageAttachment = ({ msg, chatId, onLoad, onImageClick }) => {
  const { type, content, fileName, fileSize, isChunked, id: messageId } = msg;
  const [fullContent, setFullContent] = useState(content);
  const [loading, setLoading] = useState(false);

  // If it's chunked and we haven't loaded content yet, show load button
  const needsLoading = isChunked && !fullContent;

  const handleLoadContent = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (loading) return;
    setLoading(true);

    try {
      const data = await chatService.getMessageContent(chatId, messageId);
      if (data) {
        setFullContent(data);
      } else {
        toast.error("فشل تحميل الملف");
      }
    } catch (error) {
      console.error("Error loading chunked content:", error);
      toast.error("حدث خطأ أثناء تحميل الملف");
    } finally {
      setLoading(false);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Render Load Button if needed
  if (needsLoading) {
    return (
      <div
        onClick={handleLoadContent}
        className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer group"
      >
        <div className="p-2 bg-white rounded-full shadow-sm text-main">
          {loading ? (
            <div className="w-6 h-6 border-2 border-main border-t-transparent rounded-full animate-spin" />
          ) : (
            <CloudDownload fontSize="medium" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-800 truncate">
            {fileName || "ملف كبير"}
          </p>
          <p className="text-xs text-gray-500">
            {formatSize(fileSize)} • اضغط للتحميل
          </p>
        </div>
      </div>
    );
  }

  // If content is missing and not chunked (shouldn't happen usually)
  if (!fullContent) return null;

  // Image
  if (type === "image") {
    return (
      <div className="relative group">
        <img
          src={fullContent}
          alt={fileName || "attachment"}
          className="max-w-[150px] max-h-[150px] w-auto h-auto object-cover rounded-lg cursor-zoom-in hover:opacity-90 transition-opacity border border-gray-100" // Added constraints
          loading="lazy"
          onLoad={onLoad}
          onClick={(e) => {
            e.stopPropagation();
            if (onImageClick) {
              onImageClick({ src: fullContent, alt: fileName });
            }
          }}
        />
      </div>
    );
  }

  // Video
  if (type === "video") {
    return (
      <div className="max-w-full">
        <video
          src={fullContent}
          controls
          className="w-full rounded-lg"
          onLoadedData={onLoad}
        />
      </div>
    );
  }

  // Audio & Voice
  if (type === "audio" || type === "voice") {
    return (
      <div className="w-full min-w-[250px]">
        <audio src={fullContent} controls className="w-full" />
      </div>
    );
  }

  // Documents & Archives
  let Icon = Description;
  let colorClass = "text-blue-500";
  let label = "مستند";

  if (type === "pdf") {
    Icon = PictureAsPdf;
    colorClass = "text-red-500";
    label = "ملف PDF";
  } else if (type === "zip") {
    Icon = FolderZip;
    colorClass = "text-yellow-600";
    label = "ملف مضغوط";
  }

  return (
    <a
      href={fullContent}
      download={fileName || "file"}
      className="flex items-center flex-wrap gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors group text-decoration-none"
    >
      <div className={`p-2 bg-white rounded-full shadow-sm ${colorClass}`}>
        <Icon fontSize="large" />
      </div>
      <div className="flex-1 flex-wrap min-w-0 break-words">
        <p
          className="text-sm font-bold text-gray-800 truncate"
          title={fileName}
        >
          {fileName || label}
        </p>
        <p className="text-xs text-gray-500">{formatSize(fileSize)}</p>
      </div>
      <div className="text-gray-400 group-hover:text-blue-600 transition-colors">
        <CloudDownload />
      </div>
    </a>
  );
};

export default MessageAttachment;
