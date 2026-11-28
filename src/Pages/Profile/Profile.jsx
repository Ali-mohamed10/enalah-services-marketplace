import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import { profileFromDb, profileToDb } from "../../services/profileMapper";
import { useAuth } from "../../context/AuthContext";
import ProfileSidebar from "../../Components/Profile/ProfileSidebar";
import AboutSection from "../../Components/Profile/AboutSection";
import ServicesList from "../../Components/Profile/ServicesList";
import RatingsList from "../../Components/Profile/RatingsList";
import SEO from "../../Components/SEO/SEO";
import Breadcrumbs from "../../Components/SEO/Breadcrumbs";
import {
  generateProfilePageSchema,
  generateBreadcrumbSchema,
  resolvePublicImageUrl,
  buildProfilePageTitle,
  buildProfileMetaDescription,
} from "../../data/seoConfig";
import { categories } from "../../data/serviceData";
import { Link } from "react-router-dom";
// Safe localStorage helper to prevent QuotaExceededError with targeted cache eviction
const safeSetItem = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    if (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED") {
      console.warn("Storage quota exceeded. Evicting stale cache items.");
      try {
        // Evict only cache keys without wiping session/auth
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith("profile_") || k.startsWith("services_") || k.startsWith("cache_"))) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
        localStorage.setItem(key, value);
      } catch (retryError) {
        console.warn("Could not cache profile to storage:", retryError);
      }
    }
  }
};

// Skeleton component for better perceived performance
const ProfileSkeleton = () => (
  <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 font-sans" dir="rtl">
    <div className="max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 flex flex-col items-center animate-pulse">
            <div className="w-32 h-32 rounded-full bg-gray-200 mb-4"></div>
            <div className="h-6 w-3/4 bg-gray-200 rounded mb-2"></div>
            <div className="h-4 w-1/2 bg-gray-200 rounded mb-6"></div>
            <div className="w-full h-10 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6 h-[58px] animate-pulse"></div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 min-h-[400px] animate-pulse">
            <div className="h-8 w-1/4 bg-gray-200 rounded mb-6"></div>
            <div className="space-y-3">
              <div className="h-4 w-full bg-gray-200 rounded"></div>
              <div className="h-4 w-full bg-gray-200 rounded"></div>
              <div className="h-4 w-5/6 bg-gray-200 rounded"></div>
              <div className="h-4 w-4/6 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const Profile = () => {
  const { username } = useParams();
  const [searchParams] = useSearchParams();
  const { user: currentUser, userData: currentUserData } = useAuth();
  const [profileUser, setProfileUser] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  // Read initial tab from URL ?tab=services (or default to "about")
  const [activeTab, setActiveTab] = useState(
    searchParams.get("tab") || "about",
  );
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchUserProfile = async () => {
      const isOwnProfile = currentUserData?.username === username;
      const cacheKeyPrefix = isOwnProfile ? "own" : "visitor";
      const profileCacheKey = `profile_${username}`;
      const servicesCacheKey = `services_${username}_${cacheKeyPrefix}`;

      // 1. Check Cache first for immediate rendering
      const cachedProfile = localStorage.getItem(profileCacheKey);
      const cachedServices = localStorage.getItem(servicesCacheKey);

      if (cachedProfile && cachedServices) {
        setProfileUser(JSON.parse(cachedProfile));
        setServices(JSON.parse(cachedServices));
        setLoading(false);
      } else {
        setLoading(true);
      }

      setError(null);
      try {
        const [{ data: profileRow, error: profileError }, { data: serviceRows, error: servicesError }] =
          await Promise.all([
            supabase
              .from("profiles")
              .select("*")
              .eq("username", username)
              .maybeSingle(),
            supabase.from("services").select("*").eq("username", username),
          ]);

        if (profileError) throw profileError;
        if (servicesError) throw servicesError;

        if (profileRow) {
          const userData = profileFromDb(profileRow);
          setProfileUser(userData);
          safeSetItem(profileCacheKey, JSON.stringify(userData));

          let userServices = (serviceRows || []).map((row) => ({
            id: row.id,
            userId: row.user_id,
            username: row.username,
            title: row.title,
            description: row.description,
            price: row.price,
            priceNumber: row.price_number,
            deliveryTime: row.delivery_time,
            category: row.category,
            categories: row.categories,
            mainCategory: row.main_category,
            features: row.features,
            receive: row.receive,
            coverImageUrl: row.cover_image_url,
            coverImageBase64: row.cover_image_url || "",
            galleryImageUrls: row.gallery_image_urls,
            galleryImageBase64: row.gallery_image_urls || [],
            status: row.status,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          }));

          if (!isOwnProfile) {
            userServices = userServices.filter(
              (s) => !s.status || s.status === "published",
            );
          }

          setServices(userServices);
          safeSetItem(servicesCacheKey, JSON.stringify(userServices));
        } else {
          setError("المستخدم غير موجود");
        }
      } catch (err) {
        console.error("Error fetching user profile:", err);
        if (!cachedProfile) {
          setError("حدث خطأ أثناء جلب بيانات المستخدم");
        }
      } finally {
        setLoading(false);
      }
    };

    if (username) {
      fetchUserProfile();
    }
  }, [username, currentUserData]);

  const handleUpdateProfile = async (updatedData) => {
    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update(profileToDb(updatedData))
        .eq("id", profileUser.id);
      if (updateError) throw updateError;
      setProfileUser((prev) => ({ ...prev, ...updatedData }));
    } catch (err) {
      console.error("Error updating profile:", err);
      alert("حدث خطأ أثناء تحديث الملف الشخصي");
    }
  };

  const isOwnProfile = Boolean(
    profileUser && (
      (currentUserData?.username && currentUserData.username.toLowerCase() === profileUser.username?.toLowerCase()) ||
      (currentUserData?.id && (currentUserData.id === profileUser.id || currentUserData.id === profileUser.uid)) ||
      (currentUser?.uid && (currentUser.uid === profileUser.id || currentUser.uid === profileUser.uid))
    )
  );

  if (loading && !profileUser) {
    return (
      <>
        <SEO
          title="جاري تحميل الملف الشخصي | منصة إنالة"
          description="عرض الملف الشخصي على منصة إنالة."
          canonicalUrl={username ? `/user/${username}` : undefined}
          noIndex={true}
        />
        <ProfileSkeleton />
      </>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <SEO
          title="الملف الشخصي غير موجود | منصة إنالة"
          description="الملف الشخصي المطلوب غير متاح على منصة إنالة."
          noIndex={true}
        />
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">{error}</h2>
          <p className="text-gray-500">تأكد من كتابة اسم المستخدم بشكل صحيح</p>
        </div>
      </div>
    );
  }

  const profileKeywords = [
    profileUser?.fullName || profileUser?.name,
    profileUser?.username,
    profileUser?.jobTitle,
    "إنالة",
  ].filter(Boolean).join(", ");

  const profileBreadcrumbItems = [
    { name: "الرئيسية", url: "/" },
    { name: "مقدمو الخدمات", url: "/categories" },
    {
      name:
        profileUser?.fullName ||
        profileUser?.name ||
        profileUser?.username ||
        "الملف الشخصي",
      url: `/user/${username}`,
    },
  ];

  // Derive unique categories this seller provides public services in (for internal entity linking)
  const sellerCategories = (services || []).reduce((acc, s) => {
    const rawCategory = s.category || s.mainCategory;
    if (!rawCategory) return acc;
    const found = categories.find(
      (c) => c.id === rawCategory || c.title === rawCategory,
    );
    const catId = found ? found.id : rawCategory;
    const catTitle = found ? found.title : rawCategory;
    if (!acc.some((c) => c.id === catId)) {
      acc.push({ id: catId, title: catTitle });
    }
    return acc;
  }, []);

  const profilePageSchema = generateProfilePageSchema(profileUser, services);
  const profileBreadcrumbs = generateBreadcrumbSchema(profileBreadcrumbItems);
  const combinedProfileSchemas = [profilePageSchema, profileBreadcrumbs].filter(
    Boolean,
  );
  const profileOg =
    resolvePublicImageUrl(profileUser?.profileImageUrl) ||
    resolvePublicImageUrl(profileUser?.profileImage) ||
    resolvePublicImageUrl(profileUser?.photoURL) ||
    undefined;

  return (
    <div
      className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 font-sans"
      dir="rtl"
    >
      <SEO
        title={buildProfilePageTitle(profileUser)}
        description={buildProfileMetaDescription(profileUser)}
        keywords={profileKeywords}
        canonicalUrl={`/user/${username}`}
        ogType="profile"
        ogImage={profileOg}
        ogImageAlt={profileUser?.fullName || profileUser?.username || "ملف مستقل"}
        structuredData={combinedProfileSchemas}
        noIndex={profileUser?.userType === "buyer"}
      />
      <div className="max-w-7xl mx-auto">
        <Breadcrumbs items={profileBreadcrumbItems} className="mb-6" />
        <main className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Left Sidebar (Right in RTL) */}
          <aside className="lg:col-span-1">
            <ProfileSidebar
              user={profileUser}
              isOwnProfile={isOwnProfile}
              onUpdateProfile={handleUpdateProfile}
            />

            {/* Internal Entity Links: Seller -> Relevant Categories */}
            {sellerCategories.length > 0 && (
              <nav
                className="bg-white rounded-xl shadow-xs border border-gray-100 p-5 mt-6"
                aria-label={`تصنيفات خدمات ${profileUser?.fullName || "المستقل"}`}
              >
                <h2 className="text-xs font-bold text-gray-500 mb-3 uppercase tracking-wide">
                  تصنيفات الخدمات المقدمة
                </h2>
                <div className="flex flex-wrap gap-2">
                  {sellerCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/category/${cat.id}`}
                      className="inline-flex items-center px-3 py-1.5 bg-gray-50 hover:bg-main/10 text-gray-700 hover:text-main text-xs font-semibold rounded-lg border border-gray-200 hover:border-main/30 transition-colors"
                    >
                      {cat.title}
                    </Link>
                  ))}
                </div>
              </nav>
            )}
          </aside>

          {/* Right Content (Left in RTL) */}
          <section className="lg:col-span-3">
            {/* Tabs */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6 overflow-hidden">
              <div className="flex border-b border-gray-100">
                <button
                  onClick={() => setActiveTab("about")}
                  className={`flex-1 py-4 text-center font-medium transition-colors relative ${
                    activeTab === "about"
                      ? "text-main"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  نبذة عني
                  {activeTab === "about" && (
                    <div
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-main transition-all duration-300"
                    />
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("services")}
                  className={`flex-1 py-4 text-center font-medium transition-colors relative ${
                    activeTab === "services"
                      ? "text-main"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  خدماتي
                  {activeTab === "services" && (
                    <div
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-main transition-all duration-300"
                    />
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("ratings")}
                  className={`flex-1 py-4 text-center font-medium transition-colors relative ${
                    activeTab === "ratings"
                      ? "text-main"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  التقييمات
                  {activeTab === "ratings" && (
                    <div
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-main transition-all duration-300"
                    />
                  )}
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="min-h-[400px]">
              {activeTab === "about" && (
                <AboutSection about={profileUser.about} />
              )}
              {activeTab === "services" && <ServicesList services={services} />}
              {activeTab === "ratings" && (
                <RatingsList sellerId={profileUser.id} />
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default Profile;
