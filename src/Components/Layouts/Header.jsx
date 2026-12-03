import { useCallback, useMemo, useState, useEffect, useRef, lazy, Suspense } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useUnreadMessages } from "../../context/UnreadMessagesContext";
import { useUnreadNotificationsCount } from "../../hooks/useNotifications";
import { isAdmin } from "../../utils/adminUtils";
import { calculateOrderPricing } from "../../services/platformSettingsService";

/* ─── Inline SVG icons — eliminates MUI from critical path (~50KB saved) ─── */
const SearchRoundedIcon = ({ fontSize, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} {...props}>
    <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
  </svg>
);
const MenuRoundedIcon = ({ fontSize, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} {...props}>
    <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
  </svg>
);
const CloseRoundedIcon = ({ fontSize, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} {...props}>
    <path d="M18.3 5.71a.996.996 0 00-1.41 0L12 10.59 7.11 5.7A.996.996 0 105.7 7.11L10.59 12 5.7 16.89a.996.996 0 101.41 1.41L12 13.41l4.89 4.89a.996.996 0 101.41-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4z" />
  </svg>
);
const LoginRoundedIcon = ({ fontSize, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} {...props}>
    <path d="M11 7L9.6 8.4l2.6 2.6H2v2h10.2l-2.6 2.6L11 17l5-5-5-5zm9 12h-8v2h8c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-8v2h8v14z" />
  </svg>
);
const LogoutRoundedIcon = ({ fontSize, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} {...props}>
    <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
  </svg>
);
const PersonAddAltRoundedIcon = ({ fontSize, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} {...props}>
    <path d="M13 8c0-2.21-1.79-4-4-4S5 5.79 5 8s1.79 4 4 4 4-1.79 4-4zm-2 0c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zM1 18v2h16v-2c0-2.66-5.33-4-8-4s-8 1.34-8 4zm2 0c.2-.71 3.3-2 6-2 2.69 0 5.78 1.28 6 2H3zm17-3v-3h3v-2h-3V7h-2v3h-3v2h3v3h2z" />
  </svg>
);

const SARIconSmall = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1124.14 1256.39" className={className} width={12} height={12}>
    <path
      d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"
      fill="currentColor"
    />
    <path
      d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"
      fill="currentColor"
    />
  </svg>
);

const SearchOverlay = lazy(() => import("./SearchOverlay"));
import useSearchServices from "../../hooks/useSearchServices";
import {
  subscribeToIncomingOrdersCount,
  subscribeToBuyerOrdersCount,
  subscribeToAdminNotifications,
  subscribeToPendingProblemReportsCount,
  subscribeToGeneralAdminNotifications,
  subscribeToPendingWithdrawRequests,
} from "../../services/firebaseService";
import Logo from "../../assets/imgs/Logo.webp";
import navLinks from "../../data/navLinks.jsx";

/**
 * Header Component — PERFORMANCE OPTIMIZED
 * Removed framer-motion dependency (saves ~37KB from critical path).
 * Uses CSS transitions/animations instead for menu open/close.
 */
export default function Header() {
  const { user, userData, logout } = useAuth();
  const { unreadCount = 0 } = useUnreadMessages() || {};
  const notificationsUnreadCount = useUnreadNotificationsCount(user?.uid);
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMenuVisible, setIsMenuVisible] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [headerSearchQuery, setHeaderSearchQuery] = useState("");
  const [isHeaderSearchFocused, setIsHeaderSearchFocused] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const { results: headerSearchSuggestions, loading: headerSearchLoading } = useSearchServices(headerSearchQuery);
  const [incomingOrdersCount, setIncomingOrdersCount] = useState(0);
  const [buyerOrdersCount, setBuyerOrdersCount] = useState(0);
  // Admin-specific counts
  const [adminCancelRequestsCount, setAdminCancelRequestsCount] = useState(0);
  const [adminProblemReportsCount, setAdminProblemReportsCount] = useState(0);
  const [adminGeneralNotificationsCount, setAdminGeneralNotificationsCount] =
    useState(0);
  const [adminWithdrawRequestsCount, setAdminWithdrawRequestsCount] =
    useState(0);
  const closeTimerRef = useRef(null);
  const menuRef = useRef(null);

  const isLoggedIn = Boolean(user);
  const userIsAdmin = isAdmin(userData);

  const publicLinks = useMemo(() => {
    const publicLinkIds = [
      "home",
      "all-services",
      "categories",
      "missing-services",
      "community",
      "contact",
      "complaints-suggestions",
    ];
    return publicLinkIds
      .map((id) => navLinks.find((link) => link.id === id))
      .filter(Boolean);
  }, []);

  // Handle menu open/close with CSS transition timing
  const openMenu = useCallback(() => {
    setIsMenuVisible(true);
    // Force a reflow before adding the open class for transition
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsMenuOpen(true);
      });
    });
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
    // Wait for CSS transition to finish before unmounting
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setIsMenuVisible(false);
    }, 400);
  }, []);

  const toggleMenu = useCallback(() => {
    if (isMenuOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  }, [isMenuOpen, closeMenu, openMenu]);

  // Reset active suggestion index when search query changes
  useEffect(() => {
    setActiveSuggestionIndex(-1);
  }, [headerSearchQuery]);

  // Disable body scroll when menu is open to prevent background scrolling on mobile
  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  // Close menu when clicking outside of it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isMenuOpen &&
        menuRef.current &&
        !menuRef.current.contains(event.target) &&
        !event.target.closest(".menu")
      ) {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isMenuOpen, closeMenu]);

  // Handle keyboard navigation for search suggestions (ArrowUp, ArrowDown, Enter, Escape)
  const handleKeyDown = useCallback(
    (e) => {
      const totalSuggestions = headerSearchSuggestions?.slice(0, 5).length || 0;
      const showAllIndex = totalSuggestions;
      const maxIndex = totalSuggestions > 0 ? totalSuggestions : -1;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveSuggestionIndex((prev) => (prev < maxIndex ? prev + 1 : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveSuggestionIndex((prev) => (prev > 0 ? prev - 1 : maxIndex));
      } else if (e.key === "Enter") {
        if (activeSuggestionIndex >= 0 && activeSuggestionIndex < totalSuggestions) {
          e.preventDefault();
          const selectedService = headerSearchSuggestions.slice(0, 5)[activeSuggestionIndex];
          navigate(`/service/${selectedService.id}`);
          setHeaderSearchQuery("");
          setIsHeaderSearchFocused(false);
        } else if (activeSuggestionIndex === showAllIndex) {
          e.preventDefault();
          navigate(`/search?q=${encodeURIComponent(headerSearchQuery.trim())}`);
          setIsHeaderSearchFocused(false);
        }
      } else if (e.key === "Escape") {
        setIsHeaderSearchFocused(false);
        e.target.blur();
      }
    },
    [headerSearchSuggestions, activeSuggestionIndex, headerSearchQuery, navigate]
  );

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Subscribe to incoming orders count for sellers (in_progress only)
  useEffect(() => {
    if (!user?.uid) {
      setIncomingOrdersCount(0);
      return;
    }

    // Subscribe to incoming orders count (only in_progress status)
    const unsubscribeSeller = subscribeToIncomingOrdersCount(
      user.uid,
      (count) => {
        setIncomingOrdersCount(count);
      },
    );

    return () => {
      unsubscribeSeller();
    };
  }, [user?.uid]); // Only depend on user.uid to prevent unnecessary re-subscriptions

  // Subscribe to buyer's active orders count (in_progress only)
  useEffect(() => {
    if (!user?.uid) {
      setBuyerOrdersCount(0);
      return;
    }

    // Subscribe to buyer orders count (only in_progress status)
    const unsubscribeBuyer = subscribeToBuyerOrdersCount(user.uid, (count) => {
      setBuyerOrdersCount(count);
    });

    return () => {
      unsubscribeBuyer();
    };
  }, [user?.uid]); // Only depend on user.uid to prevent unnecessary re-subscriptions

  // Subscribe to admin notification counts (cancel requests + problem reports + general)
  useEffect(() => {
    if (!userIsAdmin) {
      setAdminCancelRequestsCount(0);
      setAdminProblemReportsCount(0);
      setAdminGeneralNotificationsCount(0);
      return;
    }

    // Subscribe to pending cancellation requests
    const unsubscribeCancelRequests = subscribeToAdminNotifications(
      (notifications) => {
        setAdminCancelRequestsCount(notifications.length);
      },
    );

    // Subscribe to pending problem reports
    const unsubscribeProblemReports = subscribeToPendingProblemReportsCount(
      (count) => {
        setAdminProblemReportsCount(count);
      },
    );

    // Subscribe to general admin notifications (New Identity Requests, etc.)
    const unsubscribeGeneral = subscribeToGeneralAdminNotifications(
      (notifications) => {
        setAdminGeneralNotificationsCount(notifications.length);
      },
    );

    // Subscribe to pending withdrawal requests
    const unsubscribeWithdrawRequests = subscribeToPendingWithdrawRequests(
      (requests) => {
        setAdminWithdrawRequestsCount(requests.length);
      },
    );

    return () => {
      unsubscribeCancelRequests();
      unsubscribeProblemReports();
      unsubscribeGeneral();
      unsubscribeWithdrawRequests();
    };
  }, [userIsAdmin]);

  // Calculate total admin pending items
  const totalAdminPendingCount = useMemo(() => {
    return (
      adminCancelRequestsCount +
      adminProblemReportsCount +
      adminGeneralNotificationsCount +
      adminWithdrawRequestsCount
    );
  }, [
    adminCancelRequestsCount,
    adminProblemReportsCount,
    adminGeneralNotificationsCount,
    adminWithdrawRequestsCount,
  ]);

  // Calculate total notification count (seller + buyer orders)
  const totalOrdersCount = useMemo(() => {
    return incomingOrdersCount + buyerOrdersCount;
  }, [incomingOrdersCount, buyerOrdersCount]);

  

  const handleLogin = () => {
    navigate("/auth/signin");
    closeMenu();
  };

  const handleSignup = () => {
    navigate("/auth/signup");
    closeMenu();
  };

  const handleLogout = async () => {
    navigate("/");
    await logout();
    closeMenu();
  };

  return (
    <header
      dir="rtl"
      className="header sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md shadow-sm"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-1 lg:px-6">
        <Link
          to="/"
          className="flex flex-row-reverse items-center gap-3 px-2 py-1 text-right"
        >
          <div>
            <p className="text-lg font-semibold text-slate-900">
              منصة إنالة الإدارية
            </p>
            <p className="text-xs text-[#558baf]">Enalah Management Platform</p>
          </div>
          <div>
            {/* Explicit width/height — prevents CLS */}
            <img
              src={Logo}
              alt="شعار منصة إنالة الإدارية"
              loading="eager"
              fetchPriority="high"
              width={64}
              height={64}
              className="w-16 h-16"
            />
          </div>
        </Link>

        {/* Inline Search Bar - Visible on md screens and larger */}
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            if (headerSearchQuery.trim()) {
              navigate(`/search?q=${encodeURIComponent(headerSearchQuery.trim())}`);
              setIsHeaderSearchFocused(false);
            }
          }}
          className="hidden md:block relative max-w-[420px] lg:max-w-xl xl:max-w-2xl w-full mx-4"
        >
          <div className="relative flex items-center">
            <input
              type="text"
              value={headerSearchQuery}
              onChange={(e) => setHeaderSearchQuery(e.target.value)}
              onFocus={() => setIsHeaderSearchFocused(true)}
              onBlur={() => {
                // Delay hiding suggestions to allow clicks to register
                setTimeout(() => setIsHeaderSearchFocused(false), 200);
              }}
              onKeyDown={handleKeyDown}
              placeholder="ابحث عن الخدمة التي تريدها..."
              className="w-full pl-20 pr-10 md:pr-12 py-2 md:py-2.5 bg-slate-50 border border-slate-200 focus:border-main focus:bg-white rounded-full text-slate-800 placeholder-slate-400 font-medium text-xs lg:text-sm outline-hidden transition-all duration-200 shadow-inner"
            />
            <SearchRoundedIcon className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" fontSize="small" />
            
            {headerSearchQuery && (
              <button
                type="button"
                onClick={() => setHeaderSearchQuery("")}
                className="absolute left-17.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 rounded-full p-0.5 hover:bg-slate-100 transition"
              >
                <CloseRoundedIcon fontSize="small" style={{ width: 14, height: 14 }} />
              </button>
            )}

            <button
              type="submit"
              className="absolute left-1 top-1 bottom-1 px-5 bg-main hover:bg-main-muted text-white rounded-full text-xs font-bold transition-colors shadow-sm"
            >
              بحث
            </button>
          </div>

          {/* Suggestions Dropdown for Inline Search */}
          {isHeaderSearchFocused && headerSearchQuery.trim() && (
            <div className="absolute right-0 left-0 mt-2 bg-white border border-slate-100 shadow-xl rounded-xl z-50 overflow-hidden divide-y divide-slate-50 animate-fade-in text-right">
              {headerSearchLoading && headerSearchSuggestions.length === 0 ? (
                <div className="p-3 text-xs text-slate-400 text-center animate-pulse">جاري البحث...</div>
              ) : headerSearchSuggestions.length > 0 ? (
                <>
                  {headerSearchSuggestions.slice(0, 5).map((service, index) => (
                    <div
                      key={service.id}
                      onMouseDown={() => {
                        navigate(`/service/${service.id}`);
                        setHeaderSearchQuery("");
                      }}
                      className={`p-3 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-3 text-xs font-semibold text-slate-800 transition-colors duration-150 ${
                        index === activeSuggestionIndex ? "bg-slate-50 text-main border-r-2 border-main" : ""
                      }`}
                    >
                      <span className="truncate flex-1 hover:text-main">{service.title}</span>
                      <span className="flex items-center gap-1 text-green-600 font-bold shrink-0">
                        {(() => {
                          const p = calculateOrderPricing(service.price, 0);
                          if (p.isText) {
                            return p.originalPrice === "تطوع" ? "مجانية" : "اتصال";
                          }
                          return (
                            <>
                              {Number(p.buyerBasePrice.toFixed(2))}
                              <SARIconSmall className="text-green-600 fill-current" />
                            </>
                          );
                        })()}
                      </span>
                    </div>
                  ))}
                  <div
                    onMouseDown={() => {
                      navigate(`/search?q=${encodeURIComponent(headerSearchQuery.trim())}`);
                    }}
                    className={`p-2.5 bg-slate-50 hover:bg-slate-100 text-main text-xs font-bold text-center cursor-pointer transition-colors duration-150 ${
                      activeSuggestionIndex === headerSearchSuggestions.slice(0, 5).length ? "bg-slate-100 text-main border-r-2 border-main" : ""
                    }`}
                  >
                    عرض جميع النتائج لـ "{headerSearchQuery}"
                  </div>
                </>
              ) : (
                <div className="p-4 text-center">
                  <p className="text-xs text-slate-500 mb-2 font-medium">لا توجد خدمات مطابقة</p>
                  <button
                    type="button"
                    onMouseDown={() => {
                      setIsHeaderSearchFocused(false);
                      navigate(`/missing-services${headerSearchQuery.trim() ? `?q=${encodeURIComponent(headerSearchQuery.trim())}` : ""}`);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-main hover:text-main-muted transition cursor-pointer"
                  >
                    <span>✨ طلب خدمة غير متوفرة</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </form>

        <div className="flex items-center gap-3 md:gap-2">
          <button
            type="button"
            aria-label="بحث عن خدمات"
            onClick={() => setIsSearchOpen(true)}
            className="md:hidden flex items-center justify-center cursor-pointer rounded-full border border-slate-200 bg-white p-1.5 text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            <SearchRoundedIcon fontSize="small" />
          </button>

          <button
            type="button"
            aria-label={isMenuOpen ? "إغلاق القائمة" : "فتح القائمة"}
            onClick={toggleMenu}
            className="menu flex items-center justify-center cursor-pointer rounded-full border border-slate-200 bg-white p-1.5 text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            <span
              className="inline-flex transition-transform duration-300 ease-in-out"
              style={{
                transform: isMenuOpen ? "rotate(90deg) scale(0.9)" : "rotate(0) scale(1)",
              }}
            >
              {isMenuOpen ? (
                <CloseRoundedIcon fontSize="small" />
              ) : (
                <MenuRoundedIcon fontSize="small" />
              )}
            </span>
          </button>
        </div>
      </div>

      {/* CSS-animated slide-in menu — replaces framer-motion AnimatePresence */}
      {isMenuVisible && (
        <>
          {/* Backdrop overlay for closing menu on click outside */}
          <div
            className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-[2px] transition-opacity duration-300 ease-in-out cursor-pointer"
            style={{
              opacity: isMenuOpen ? 1 : 0,
              pointerEvents: isMenuOpen ? "auto" : "none",
            }}
            onClick={closeMenu}
          />
          <aside
            ref={menuRef}
            className="fixed inset-y-0 right-0 z-[70] w-80 max-w-[85vw] h-dvh max-h-dvh bg-white shadow-2xl flex flex-col overflow-hidden"
            style={{
              transition: "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease-in-out",
              transform: isMenuOpen ? "translate3d(0, 0, 0)" : "translate3d(100%, 0, 0)",
              opacity: isMenuOpen ? 1 : 0,
              willChange: "transform, opacity",
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 shrink-0 bg-white">
              <p className="text-xl font-bold text-slate-900">القائمة</p>
              <button
                type="button"
                aria-label="إغلاق القائمة"
                onClick={closeMenu}
                className="rounded-full border border-slate-200 bg-white p-2 text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                <CloseRoundedIcon fontSize="small" />
              </button>
            </div>

            {isLoggedIn ? (
              <nav
                dir="rtl"
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-2 pb-12 flex flex-col gap-1 bg-white scrollbar-thin scrollbar-thumb-slate-200"
              >
                {/* User quick profile preview */}
                <Link
                  to={`/user/${userData?.username || ""}`}
                  onClick={closeMenu}
                  className="mb-1 p-2.5 rounded-2xl bg-gradient-to-l from-slate-50 to-slate-100/70 hover:from-slate-100 hover:to-slate-100 border border-slate-200/70 transition-all flex items-center gap-3 shrink-0 group"
                >
                  <div className="w-10 h-10 rounded-full bg-main/10 text-main flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden border border-main/20 shadow-xs">
                    {userData?.profileImageUrl ? (
                      <img
                        src={userData.profileImageUrl}
                        alt={userData?.fullName || "المستخدم"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{(userData?.fullName || user?.email || "م")[0].toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    <p className="text-sm font-bold text-slate-900 truncate group-hover:text-main transition-colors">
                      {userData?.fullName || "مستخدم إنالة"}
                    </p>
                    <p className="text-xs text-slate-500 truncate" dir="ltr">
                      @{userData?.username || "user"}
                    </p>
                  </div>
                </Link>

                {navLinks.map((link, index) => {
                  const prevLink = navLinks[index - 1];
                  const isNewSection = !prevLink || prevLink.section !== link.section;
                  const isMessagesLink = link.path.includes("messages");
                  const isOrdersLink = link.path.includes("orders");
                  const isNotificationsLink = link.id === "notifications";

                  // Determine the path for notifications based on admin status
                  let linkPath = link.path.replace(
                    ":username",
                    userData?.username || "",
                  );

                  // If it's notifications link and user is admin, change path
                  if (isNotificationsLink && userIsAdmin) {
                    linkPath = "/admin/notifications";
                  }

                  return (
                    <div key={link.id} className="flex flex-col">
                      {isNewSection && (
                        <div className={`flex items-center gap-2 px-2 pb-1 ${index > 0 ? "pt-2.5 mt-1 border-t border-slate-100" : "pt-1"}`}>
                          <span className="text-[11px] font-bold text-slate-400 select-none">
                            {link.section === "account"
                              ? "الحساب الشخصي"
                              : link.section === "browse"
                              ? "تصفح المنصة"
                              : "المساعدة والدعم"}
                          </span>
                        </div>
                      )}

                      <Link
                        to={linkPath}
                        onClick={closeMenu}
                        className="relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 shrink-0"
                        style={{
                          animation: `slideInRight 0.3s ease-out ${0.02 * index}s both`,
                        }}
                      >
                        {link.icon && (
                          <link.icon
                            fontSize="small"
                            className="text-slate-500 shrink-0"
                          />
                        )}
                        <span className="truncate">{link.label}</span>

                        {/* Messages Badge — show only when unreadCount >= 1 */}
                        {isMessagesLink && unreadCount > 0 && (
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 min-w-[18px] h-[18px] bg-main text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-pulse shadow-xs">
                            {unreadCount}
                          </span>
                        )}

                        {/* Orders Badge — show only when totalOrdersCount >= 1 */}
                        {isOrdersLink && totalOrdersCount > 0 && (
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 min-w-[18px] h-[18px] bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-pulse shadow-xs">
                            {totalOrdersCount}
                          </span>
                        )}

                        {/* Notifications Badge - Admin: show only when totalAdminPendingCount >= 1 */}
                        {isNotificationsLink &&
                          userIsAdmin &&
                          totalAdminPendingCount > 0 && (
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 min-w-[18px] h-[18px] bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-pulse shadow-xs">
                              {totalAdminPendingCount}
                            </span>
                          )}

                        {/* Notifications Badge - Regular user: show only when notificationsUnreadCount >= 1 */}
                        {isNotificationsLink &&
                          !userIsAdmin &&
                          notificationsUnreadCount > 0 && (
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 shadow-xs">
                              {notificationsUnreadCount}
                            </span>
                          )}
                      </Link>
                    </div>
                  );
                })}

                <div className="my-2 border-t border-slate-100 shrink-0" />

                {/* Admin Dashboard Button - Only for Admins */}
                {userIsAdmin && (
                  <Link
                    to="/admin/dashboard"
                    onClick={closeMenu}
                    className="mb-1 shrink-0 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-main-muted via-main to-main-muted px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-main/20 hover:shadow-xl hover:shadow-main/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                    </svg>
                    <span>لوحة التحكم الإدارية</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="shrink-0 flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-900 transition hover:bg-slate-50 cursor-pointer"
                >
                  <LogoutRoundedIcon fontSize="small" />
                  <span>تسجيل الخروج</span>
                </button>
              </nav>
            ) : (
              <nav
                dir="rtl"
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 pb-12 flex flex-col gap-1 bg-white scrollbar-thin scrollbar-thumb-slate-200"
              >
                <button
                  type="button"
                  onClick={handleLogin}
                  className="flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer shrink-0"
                >
                  <LoginRoundedIcon fontSize="small" />
                  <span>تسجيل الدخول</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignup}
                  className="flex items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <PersonAddAltRoundedIcon fontSize="small" />
                  <span>إنشاء حساب جديد</span>
                </button>

                <hr className="border-slate-100 my-2 shrink-0" />

                <div className="px-2 pb-1 text-[11px] font-bold text-slate-400 select-none">
                  تصفح المنصة
                </div>

                {publicLinks.map((link, index) => {
                  const isFirstSupport = link.id === "contact";
                  return (
                    <div key={link.id} className="flex flex-col">
                      {isFirstSupport && (
                        <div className="flex items-center gap-2 px-2 pb-1 pt-2.5 mt-1 border-t border-slate-100">
                          <span className="text-[11px] font-bold text-slate-400 select-none">
                            المساعدة والدعم
                          </span>
                        </div>
                      )}
                      <Link
                        to={link.path}
                        onClick={closeMenu}
                        className="relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 shrink-0"
                        style={{
                          animation: `slideInRight 0.3s ease-out ${0.03 * index}s both`,
                        }}
                      >
                        {link.icon && (
                          <link.icon
                            fontSize="small"
                            className="text-slate-500 shrink-0"
                          />
                        )}
                        <span className="truncate">{link.label}</span>
                      </Link>
                    </div>
                  );
                })}
              </nav>
            )}
          </aside>
        </>
      )}

      {isSearchOpen && (
        <Suspense fallback={null}>
          <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
        </Suspense>
      )}
    </header>
  );
}
