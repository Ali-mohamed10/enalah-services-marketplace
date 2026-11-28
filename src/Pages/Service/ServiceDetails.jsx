import { useEffect, useState, useRef, useMemo, lazy, Suspense } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import SEO from "../../Components/SEO/SEO";
import Breadcrumbs from "../../Components/SEO/Breadcrumbs";
import { generateServiceSchema, generateBreadcrumbSchema, safeToIsoString, defaultOgImage, resolvePublicImageUrl, buildServicePageTitle, buildServiceMetaDescription } from "../../data/seoConfig";
import { resolveCategoryFromService } from "../../utils/routingSeo";

import { useAuth } from "../../context/AuthContext";
import {
  toggleFavoriteService,
  checkIsFavorite,
} from "../../services/firebaseService";
import {
  cachedGetServiceById,
  cachedGetUserPublicData,
  getCachedServiceSync,
} from "../../utils/userCache";
import { isAdmin } from "../../utils/adminUtils";
import { trackServiceViewAndNotify } from "../../utils/notificationUtils";
import { trackViewService } from "../../utils/analytics";

// Components
import ServiceHeader from "../../Components/ServiceDetails/ServiceHeader";
import ServiceGallery from "../../Components/ServiceDetails/ServiceGallery";
import ServiceDescription from "../../Components/ServiceDetails/ServiceDescription";
import ServiceAnswerSection from "../../Components/ServiceDetails/ServiceAnswerSection";
import OwnerCard from "../../Components/ServiceDetails/OwnerCard";
import ServiceActions from "../../Components/ServiceDetails/ServiceActions";
import SkeletonLoader from "../../Components/ServiceDetails/SkeletonLoader";
import ServiceViewersModal from "../../Components/ServiceDetails/ServiceViewersModal";
import { Favorite, FavoriteBorder, Warning } from "@mui/icons-material";

const RelatedServices = lazy(() =>
  import("../../Components/ServiceDetails/RelatedServices"),
);

const ServiceDetails = () => {
  const { id } = useParams();
  const { user, userData } = useAuth();
  const navigate = useNavigate();

  const [service, setService] = useState(() => getCachedServiceSync(id));
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(() => !getCachedServiceSync(id));
  const [error, setError] = useState(null);
  const trackedServiceIdRef = useRef(null);

  const [isViewersModalOpen, setIsViewersModalOpen] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loadingFav, setLoadingFav] = useState(false);
  const [toast, setToast] = useState(null);

  const userRef = useRef(user);
  const userDataRef = useRef(userData);
  userRef.current = user;
  userDataRef.current = userData;

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        if (!service && !getCachedServiceSync(id)) {
          setLoading(true);
        }
        setError(null);

        // 1. Fetch Service from cache / network
        const serviceData = await cachedGetServiceById(id);
        if (!isMounted) return;

        if (!serviceData) {
          setError("الخدمة غير موجودة");
          setLoading(false);
          return;
        }

        // Check Access: If explicitly pending_verification, only owner or admin can see it
        const isOwner = userRef.current?.uid === serviceData.userId;
        const userIsAdmin = isAdmin(userDataRef.current);

        if (
          serviceData.status === "pending_verification" &&
          !isOwner &&
          !userIsAdmin
        ) {
          setError("هذه الخدمة قيد المراجعة ولا يمكن عرضها حالياً");
          setLoading(false);
          return;
        }

        setService(serviceData);
        setLoading(false); // Stop loading immediately once service details arrive

        // 2. Fetch Owner asynchronously without blocking service view or SEO
        if (serviceData.userId) {
          cachedGetUserPublicData(serviceData.userId)
            .then((ownerData) => {
              if (isMounted) setOwner(ownerData);
            })
            .catch(() => {});
        }
      } catch (err) {
        if (isMounted) {
          console.error("Error fetching details:", err);
          setError("حدث خطأ أثناء تحميل البيانات");
          setLoading(false);
        }
      }
    };

    if (id) {
      fetchData();
    }

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Handle access verification if auth state resolves after service is loaded
  useEffect(() => {
    if (service && service.status === "pending_verification") {
      const isOwner = user?.uid === service.userId;
      const userIsAdmin = isAdmin(userData);
      if (!isOwner && !userIsAdmin) {
        setError("هذه الخدمة قيد المراجعة ولا يمكن عرضها حالياً");
      } else {
        setError(null);
      }
    }
  }, [service, user?.uid, userData]);

  useEffect(() => {
    if (user && id) {
      checkIsFavorite(user.uid, id).then(setIsFavorite);
    }
  }, [user, id]);

  // Reset tracking flag when viewing a different service
  useEffect(() => {
    trackedServiceIdRef.current = null;
  }, [id]);

  // Track service view and dispatch notifications/email if applicable (strictly once per service view)
  useEffect(() => {
    if (!loading && service?.id && service?.userId && trackedServiceIdRef.current !== service.id) {
      trackedServiceIdRef.current = service.id;
      const isOwnerUser = user?.uid === service.userId;
      const isCurrentAdmin = isAdmin(userData);
      trackServiceViewAndNotify({
        service,
        viewerUser: user,
        viewerData: userData,
        isOwner: isOwnerUser,
        isAdmin: isCurrentAdmin,
        ownerData: owner,
      }).then((res) => {
        if (res?.viewsCountIncremented) {
          setService((prev) =>
            prev
              ? {
                  ...prev,
                  viewsCount:
                    Number(prev.viewsCount ?? prev.views_count ?? 0) + 1,
                }
              : prev,
          );
        }
      });

      // Track GA4 view_service event
      trackViewService({
        serviceId: service.id,
        title: service.title,
        category: service.category || service.mainCategory,
        price: Number(service.price || 0),
        sellerId: service.userId,
      });
    }
  }, [loading, service, user, userData, owner]);

  const handleFavoriteClick = async () => {
    if (!user) {
      navigate("/auth/signin");
      return;
    }
    if (loadingFav) return;
    setLoadingFav(true);

    try {
      const newStatus = await toggleFavoriteService(user.uid, id, isFavorite);
      setIsFavorite(newStatus);
      setToast({
        message: newStatus
          ? "تمت إضافة الخدمة إلى المفضلة"
          : "تمت إزالة الخدمة من المفضلة",
        type: "success",
      });
    } catch (error) {
      console.error("Favorite error:", error);
      setToast({ message: "حدث خطأ، حاول مرة أخرى", type: "error" });
    } finally {
      setLoadingFav(false);
      setTimeout(() => setToast(null), 3000);
    }
  };

  // Hooks must run before any early return (Rules of Hooks)
  const categoryRoute = useMemo(
    () => resolveCategoryFromService(service),
    [service],
  );

  const breadcrumbItems = useMemo(
    () => [
      { name: "الرئيسية", url: "/" },
      { name: "التصنيفات", url: "/categories" },
      {
        name: categoryRoute.title,
        url: categoryRoute.path,
      },
      { name: service?.title || "الخدمة", url: `/service/${id}` },
    ],
    [categoryRoute.title, categoryRoute.path, service?.title, id],
  );

  const serviceSchema = useMemo(
    () => (service ? generateServiceSchema(service, owner) : null),
    [service, owner],
  );

  const serviceBreadcrumbs = useMemo(
    () => generateBreadcrumbSchema(breadcrumbItems),
    [breadcrumbItems],
  );

  const combinedServiceSchemas = useMemo(
    () => [serviceSchema, serviceBreadcrumbs].filter(Boolean),
    [serviceSchema, serviceBreadcrumbs],
  );

  if (loading && !service) {
    return (
      <>
        <SEO
          title="جاري تحميل الخدمة | منصة إنالة"
          description="عرض تفاصيل الخدمة على منصة إنالة."
          canonicalUrl={`/service/${id}`}
          noIndex={true}
        />
        <SkeletonLoader />
      </>
    );
  }

  if (error || !service) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center px-4">
        <SEO
          title="الخدمة غير متاحة | منصة إنالة"
          description="هذه الخدمة غير متاحة حالياً على منصة إنالة."
          noIndex={true}
        />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">عذراً!</h2>
        <p className="text-gray-600 mb-6">{error || "الخدمة غير موجودة"}</p>
        <Link
          to="/"
          className="px-6 py-2 bg-main text-white rounded-lg hover:bg-main-muted transition-colors shadow-md shadow-main/20"
        >
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  const isOwner = user?.uid === service.userId;
  const userIsAdmin = isAdmin(userData);
  const canViewStats = isOwner || userIsAdmin;

  const serviceKeywords = [
    service.title,
    service.category,
    service.mainCategory,
    owner?.jobTitle || "",
    "إنالة",
  ].filter(Boolean).join(", ");

  const coverImg =
    resolvePublicImageUrl(service.coverImageUrl) ||
    resolvePublicImageUrl(service.coverImageBase64) ||
    defaultOgImage;

  const pageTitle = buildServicePageTitle(service, owner);
  const pageDescription = buildServiceMetaDescription(service);

  return (
    <div className="min-h-screen bg-gray-50 py-8 font-sans" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SEO 
          title={pageTitle}
          description={pageDescription}
          keywords={serviceKeywords}
          canonicalUrl={`/service/${id}`}
          ogImage={coverImg}
          ogImageAlt={service.title}
          ogType="website"
          structuredData={combinedServiceSchemas}
          modifiedTime={safeToIsoString(service.updatedAt)}
          publishedTime={safeToIsoString(service.createdAt)}
        />

        <div className="mb-6 flex items-center justify-between gap-3">
          <Breadcrumbs items={breadcrumbItems} />
          
          {!isOwner && (
            <button
              onClick={handleFavoriteClick}
              disabled={loadingFav}
              className={`shrink-0 py-2 px-4 text-sm font-bold rounded-xl border transition-all flex items-center gap-2 shadow-xs ${isFavorite
                  ? "bg-red-50 text-red-600 border-red-100"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
            >
              {loadingFav ? (
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : isFavorite ? (
                <Favorite fontSize="small" />
              ) : (
                <FavoriteBorder fontSize="small" />
              )}
              {isFavorite ? "في المفضلة" : "أضف للمفضلة"}
            </button>
          )}
        </div>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Service Article */}
          <article className="lg:col-span-2 min-w-0 max-w-full" aria-label={`تفاصيل خدمة ${service.title}`}>
            <ServiceHeader
              title={service.title}
              category={service.category || service.mainCategory}
              categoryPath={categoryRoute.path}
              price={service.price}
              deliveryTime={service.deliveryTime}
              isOwner={isOwner}
              viewsCount={service.viewsCount ?? service.views_count ?? 0}
              canViewStats={canViewStats}
              onOpenViewersModal={() => setIsViewersModalOpen(true)}
            />

            <ServiceGallery
              title={service.title}
              coverImage={service.coverImageUrl || service.coverImageBase64}
              galleryImages={
                service.galleryImageUrls?.length
                  ? service.galleryImageUrls
                  : service.galleryImagesBase64 || []
              }
            />

            <ServiceDescription description={service.description} />

            <ServiceAnswerSection
              service={service}
              owner={owner}
              categoryRoute={categoryRoute}
            />

            {/* Internal Entity Link: Service -> Category Hub */}
            <div className="mt-6 p-4 rounded-xl bg-white border border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
              <span className="text-sm sm:text-base text-gray-600 font-medium">
                استكشف المزيد من الحلول المشابهة في هذا المجال:
              </span>
              <Link
                to={categoryRoute.path}
                className="text-sm sm:text-base font-bold text-main hover:text-main-muted hover:underline inline-flex items-center gap-1.5 shrink-0"
              >
                <span>تصفح كافة خدمات {categoryRoute.title}</span>
                <span aria-hidden="true">←</span>
              </Link>
            </div>
          </article>

          {/* Sidebar Column */}
          <aside className="lg:col-span-1" aria-label="شراء الخدمة وبيانات البائع">
            <ServiceActions service={service} user={user} isOwner={isOwner} />

            <OwnerCard owner={owner} />
            {owner?.username ? (
              <div className="mt-3 text-center">
                <Link
                  to={`/user/${owner.username}`}
                  className="inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-main hover:text-main-muted hover:underline transition-colors"
                >
                  <span>الملف التعريفي للمستقل {owner.fullName || owner.username}</span>
                  <span aria-hidden="true">←</span>
                </Link>
              </div>
            ) : null}
          </aside>
        </main>

        <Suspense fallback={null}>
          <RelatedServices
            currentServiceId={service.id}
            categoryId={categoryRoute.id || "all-services"}
            categoryTitle={categoryRoute.title}
            categoryPath={categoryRoute.path}
          />
        </Suspense>
      </div>

      {/* Service Viewers Popup Modal */}
      {canViewStats && (
        <ServiceViewersModal
          isOpen={isViewersModalOpen}
          onClose={() => setIsViewersModalOpen(false)}
          serviceId={service.id}
          serviceTitle={service.title}
          viewsCount={service.viewsCount ?? service.views_count ?? 0}
          ownerId={service.userId}
        />
      )}

      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-100 px-6 py-3 rounded-lg shadow-xl flex items-center gap-3 ${toast.type === "error"
              ? "bg-red-600 text-white"
              : "bg-gray-900 text-white"
            }`}
        >
          {toast.type === "success" ? (
            <Favorite className="text-red-400" />
          ) : (
            <Warning className="text-yellow-400" />
          )}
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default ServiceDetails;
