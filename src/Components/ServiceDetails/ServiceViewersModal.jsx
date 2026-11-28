import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Close,
  Visibility,
  Person,
  Search,
  OpenInNew,
  AccessTime,
  Group,
  Public,
} from "@mui/icons-material";
import { supabase } from "../../lib/supabaseClient";
import { getServiceViewers } from "../../services/firebaseService";
import { cachedGetUserPublicData } from "../../utils/userCache";
import { formatRelativeTime } from "../../utils/dateUtils";

/**
 * Format timestamp into human-readable Arabic relative time.
 */
const formatArabicRelativeTime = (timestamp) => {
  return formatRelativeTime(timestamp, "غير محدد");
};

/**
 * Skeleton Loader for viewer cards
 */
const ViewersSkeleton = () => (
  <div className="space-y-3 p-4">
    {[1, 2, 3, 4].map((n) => (
      <div
        key={n}
        className="flex items-center gap-3 p-3.5 bg-gray-50/80 rounded-xl border border-gray-100 animate-pulse"
      >
        <div className="w-12 h-12 rounded-full bg-gray-200 shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="h-4 bg-gray-200 rounded w-1/3" />
          <div className="h-3 bg-gray-200 rounded w-1/4" />
        </div>
        <div className="w-20 h-7 bg-gray-200 rounded-lg shrink-0" />
      </div>
    ))}
  </div>
);

/**
 * ServiceViewersModal Component
 */
const ServiceViewersModal = ({
  isOpen,
  onClose,
  serviceId,
  serviceTitle = "",
  viewsCount = 0,
  ownerId = null,
}) => {
  const navigate = useNavigate();
  const [viewers, setViewers] = useState([]);
  const [liveViewsCount, setLiveViewsCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Load viewers list when modal is opened
  useEffect(() => {
    if (!isOpen || !serviceId) return;

    let isMounted = true;
    setLoading(true);
    setSearchQuery("");

    const fetchViewers = async () => {
      try {
        const [rawList, svcRes] = await Promise.all([
          getServiceViewers(serviceId, ownerId),
          supabase
            .from("services")
            .select("views_count")
            .eq("id", serviceId)
            .maybeSingle(),
        ]);

        if (svcRes?.data?.views_count != null && isMounted) {
          setLiveViewsCount(Number(svcRes.data.views_count));
        }

        // Enrich viewers with up-to-date public profile data if available
        const enrichedList = await Promise.all(
          rawList.map(async (v) => {
            try {
              if (v.viewerId) {
                const freshData = await cachedGetUserPublicData(v.viewerId);
                if (freshData) {
                  return {
                    ...v,
                    viewerName:
                      freshData.fullName || freshData.username || v.viewerName,
                    viewerUsername: freshData.username || v.viewerUsername,
                    viewerPhoto:
                      freshData.profileImageUrl ||
                      freshData.profileImageBase64 ||
                      v.viewerPhoto,
                    viewerJobTitle: freshData.jobTitle || v.viewerJobTitle,
                  };
                }
              }
            } catch {
              // Fall back to stored info
            }
            return v;
          }),
        );

        if (isMounted) {
          setViewers(enrichedList);
        }
      } catch (err) {
        console.error("Failed to load service viewers:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchViewers();

    return () => {
      isMounted = false;
    };
  }, [isOpen, serviceId, ownerId]);

  // Lock body scroll while modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Handle Escape key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Filter viewers based on search query
  const filteredViewers = useMemo(() => {
    if (!searchQuery.trim()) return viewers;
    const q = searchQuery.toLowerCase().trim();
    return viewers.filter(
      (v) =>
        (v.viewerName && v.viewerName.toLowerCase().includes(q)) ||
        (v.viewerUsername && v.viewerUsername.toLowerCase().includes(q)) ||
        (v.viewerJobTitle && v.viewerJobTitle.toLowerCase().includes(q)),
    );
  }, [viewers, searchQuery]);

  // Calculate statistics (guarantee totalViews is never lower than registered viewers)
  const stats = useMemo(() => {
    const registeredCount = viewers.length;
    const baseViews =
      liveViewsCount !== null ? liveViewsCount : Number(viewsCount || 0);
    const totalViews = Math.max(baseViews, registeredCount);
    const guestViews = Math.max(0, totalViews - registeredCount);
    return { registeredCount, totalViews, guestViews };
  }, [viewers, viewsCount, liveViewsCount]);

  // Handle navigate to profile
  const handleProfileClick = useCallback(
    (viewer) => {
      onClose();
      const path = viewer.viewerUsername
        ? `/user/${viewer.viewerUsername}`
        : `/user/${viewer.viewerId}`;
      navigate(path);
    },
    [navigate, onClose],
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewers-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] transition-all transform animate-scale-up"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-gray-100 bg-gradient-to-r from-main-soft/60 via-white to-main-soft/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-main-soft text-main flex items-center justify-center shrink-0 shadow-2xs border border-main/10">
              <Visibility style={{ fontSize: 20 }} />
            </div>
            <div className="min-w-0">
              <h2
                id="viewers-modal-title"
                className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2 truncate"
              >
                الأشخاص الذين شاهدوا الخدمة
              </h2>
              {serviceTitle && (
                <p className="text-xs text-gray-500 truncate max-w-xs sm:max-w-sm">
                  {serviceTitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-gray-100/80 hover:bg-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Close style={{ fontSize: 20 }} />
          </button>
        </div>

        {/* Summary Stats Cards */}
        <div className="grid grid-cols-3 gap-2 p-3 sm:p-4 bg-gray-50/60 border-b border-gray-100">
          <div className="bg-white p-2.5 rounded-xl border border-gray-100/80 text-center shadow-2xs hover:border-main/20 transition-colors">
            <div className="flex items-center justify-center gap-1 text-main mb-0.5">
              <Visibility style={{ fontSize: 15 }} />
              <span className="text-[11px] font-medium text-gray-500">
                إجمالي
              </span>
            </div>
            <p className="text-base font-extrabold text-gray-900">
              {Number(stats.totalViews).toLocaleString("ar-EG")}
            </p>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-gray-100/80 text-center shadow-2xs hover:border-secondary/20 transition-colors">
            <div className="flex items-center justify-center gap-1 text-secondary mb-0.5">
              <Group style={{ fontSize: 15 }} />
              <span className="text-[11px] font-medium text-gray-500">
                أعضاء
              </span>
            </div>
            <p className="text-base font-extrabold text-secondary">
              {Number(stats.registeredCount).toLocaleString("ar-EG")}
            </p>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-gray-100/80 text-center shadow-2xs hover:border-amber-200 transition-colors">
            <div className="flex items-center justify-center gap-1 text-amber-600 mb-0.5">
              <Public style={{ fontSize: 15 }} />
              <span className="text-[11px] font-medium text-gray-500">
                زوار
              </span>
            </div>
            <p className="text-base font-extrabold text-amber-600">
              {Number(stats.guestViews).toLocaleString("ar-EG")}
            </p>
          </div>
        </div>

        {/* Search Bar (if list > 2) */}
        {viewers.length > 2 && (
          <div className="p-3 border-b border-gray-100 bg-white">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالاسم أو اسم المستخدم..."
                className="w-full pr-9 pl-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-main focus:ring-1 focus:ring-main focus:bg-white transition-all"
              />
              <Search
                style={{ fontSize: 18 }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              />
            </div>
          </div>
        )}

        {/* Viewers List Container */}
        <div className="flex-1 overflow-y-auto min-h-[220px] max-h-[440px] divide-y divide-gray-100 p-3 sm:p-4">
          {loading ? (
            <ViewersSkeleton />
          ) : filteredViewers.length > 0 ? (
            <div className="space-y-2.5">
              {filteredViewers.map((viewer) => (
                <div
                  key={viewer.viewerId || viewer.id}
                  onClick={() => handleProfileClick(viewer)}
                  className="group flex items-center justify-between gap-3 p-3 rounded-xl hover:bg-main-soft/30 border border-gray-100/80 hover:border-main/30 transition-all duration-200 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* User Avatar */}
                    <div className="relative shrink-0">
                      {viewer.viewerPhoto ? (
                        <img
                          src={viewer.viewerPhoto}
                          alt={viewer.viewerName}
                          className="w-11 h-11 rounded-full object-cover border border-gray-200 shadow-2xs group-hover:ring-2 group-hover:ring-main transition-all"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                            e.currentTarget.nextSibling.style.display = "flex";
                          }}
                        />
                      ) : null}
                      <div
                        style={{
                          display: viewer.viewerPhoto ? "none" : "flex",
                        }}
                        className="w-11 h-11 rounded-full bg-gradient-to-br from-main to-primary-muted text-white font-bold text-sm items-center justify-center border border-main/20 shadow-2xs group-hover:ring-2 group-hover:ring-main transition-all"
                      >
                        {(viewer.viewerName || "م")[0]}
                      </div>
                    </div>

                    {/* User Info */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-main transition-colors truncate">
                          {viewer.viewerName}
                        </h4>
                        {viewer.viewCount > 1 && (
                          <span className="text-[10px] bg-main-soft text-main border border-main/20 px-1.5 py-0.5 rounded-full font-medium">
                            شاهد {viewer.viewCount} مرات
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-gray-500 flex-wrap mt-0.5">
                        {viewer.viewerUsername && (
                          <span className="text-gray-400 font-mono">
                            @{viewer.viewerUsername}
                          </span>
                        )}
                        {viewer.viewerJobTitle && (
                          <span className="bg-gray-100 text-gray-600 px-1.5 py-0.2 rounded text-[10px] truncate max-w-[140px]">
                            {viewer.viewerJobTitle}
                          </span>
                        )}
                      </div>

                      {/* View Timestamp */}
                      <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-1">
                        <AccessTime style={{ fontSize: 12 }} />
                        <span>
                          {formatArabicRelativeTime(viewer.lastViewedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* View Profile Action */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProfileClick(viewer);
                    }}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-main bg-main-soft hover:bg-main hover:text-white transition-all cursor-pointer border border-main/15 shadow-2xs"
                  >
                    <span>الملف</span>
                    <OpenInNew style={{ fontSize: 13 }} />
                  </button>
                </div>
              ))}
            </div>
          ) : viewers.length === 0 ? (
            /* Empty State: No registered viewers yet */
            <div className="text-center py-10 px-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-main-soft text-main flex items-center justify-center mb-3 border border-main/10">
                <Person style={{ fontSize: 28 }} />
              </div>
              <h3 className="text-sm font-bold text-gray-800 mb-1">
                لا يوجد أعضاء مسجلون شاهدوا هذه الخدمة حتى الآن
              </h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                {stats.totalViews > 0
                  ? `المشاهدات المسجلة (${stats.totalViews}) هي لزوار غير مسجلين في المنصة.`
                  : "عندما يزور أي مستخدم مسجل صفحة خدمتك، سيظهر حسابه هنا لتتمكن من التواصل معه."}
              </p>
            </div>
          ) : (
            /* Empty State: No search results */
            <div className="text-center py-8 px-4 text-gray-500 text-xs">
              لا توجد نتائج تطابق بحثك "{searchQuery}"
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default React.memo(ServiceViewersModal);
