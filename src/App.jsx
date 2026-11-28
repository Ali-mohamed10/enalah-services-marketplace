import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { lazy, Suspense, useEffect, memo } from "react";
import Loader from "./Components/Loader";
import Layout from "./Components/Layouts/Layout";
import { HelmetProvider } from "react-helmet-async";
import ErrorBoundary from "./Components/Common/ErrorBoundary";
import lazyWithRetry from "./utils/lazyWithRetry";
import UrlNormalizer from "./Components/SEO/UrlNormalizer";
import GoogleAnalyticsTracker from "./Components/SEO/GoogleAnalyticsTracker";

import { NotificationProvider } from "./context/NotificationContext";
import { UnreadMessagesProvider } from "./context/UnreadMessagesContext";

// Lazy load ToastContainer — it's not critical for initial render
const LazyToastContainer = lazy(() =>
  import("react-toastify").then((m) => ({
    default: m.ToastContainer,
  })),
);

// Lazy load pages
const Home = lazyWithRetry(() => import("./Pages/Home"));
const SignIn = lazyWithRetry(() => import("./Pages/Auth/SignIn"));
const SignUp = lazyWithRetry(() => import("./Pages/Auth/SignUp"));
const ForgetPassword = lazyWithRetry(() => import("./Pages/Auth/ForgetPassword"));
const ResetPassword = lazyWithRetry(() => import("./Pages/Auth/ResetPassword"));
const Profile = lazyWithRetry(() => import("./Pages/Profile/Profile"));
const CreateService = lazyWithRetry(() => import("./Pages/Service/CreateService"));
const ServiceDetails = lazyWithRetry(() => import("./Pages/Service/ServiceDetails"));
const FavoritesPage = lazyWithRetry(() => import("./Pages/Favorites/FavoritesPage"));
const EditService = lazyWithRetry(() => import("./Pages/Service/EditService"));
const ChatPage = lazyWithRetry(() => import("./Pages/Chat/ChatPage"));
const InboxPage = lazyWithRetry(() => import("./Pages/Chat/InboxPage"));
const CategoryPage = lazyWithRetry(() => import("./Pages/Category/CategoryPage"));
const SearchResultsPage = lazyWithRetry(() => import("./Pages/Search/SearchResultsPage"));
const PaymentSuccess = lazyWithRetry(() => import("./Pages/Payment/PaymentSuccess"));
const PaymentFailed = lazyWithRetry(() => import("./Pages/Payment/PaymentFailed"));
const DeferredPaymentPage = lazyWithRetry(() => import("./Pages/Payment/DeferredPaymentPage"));
const OrdersPage = lazyWithRetry(() => import("./Pages/Orders/OrdersPage"));
const SellerIncomingOrders = lazyWithRetry(
  () => import("./Pages/Orders/SellerIncomingOrders"),
);
const WalletPage = lazyWithRetry(() => import("./Pages/Wallet/WalletPage"));
const AdminNotificationsPage = lazyWithRetry(
  () => import("./Pages/Admin/AdminNotificationsPage"),
);
const AdminOrderChatPage = lazyWithRetry(
  () => import("./Pages/Admin/AdminOrderChatPage"),
);
const AdminProblemReportsPage = lazyWithRetry(
  () => import("./Pages/Admin/AdminProblemReportsPage"),
);
const NotificationsPage = lazyWithRetry(
  () => import("./Pages/Notifications/NotificationsPage"),
);
const CommunityPage = lazyWithRetry(
  () => import("./Pages/Community/EnalahCommunityPage"),
);
const MissingServicesPage = lazyWithRetry(
  () => import("./Pages/Community/MissingServicesPage"),
);
const PostDetails = lazyWithRetry(() => import("./Pages/Community/PostDetails"));
const MainCategory = lazyWithRetry(() => import("./Pages/Category/MainCategory"));
const ContactPage = lazyWithRetry(() => import("./Pages/ContactPage"));
const AboutPage = lazyWithRetry(() => import("./Pages/AboutPage"));
const AdminDashboard = lazyWithRetry(() => import("./Pages/Admin/AdminDashboard"));
const AdminUsersPage = lazyWithRetry(() => import("./Pages/Admin/AdminUsersPage"));
const AdminServicesPage = lazyWithRetry(() => import("./Pages/Admin/AdminServicesPage"));
const AdminOngoingOrders = lazyWithRetry(() => import("./Pages/Admin/AdminOngoingOrders"));
const AdminCompletedOrders = lazyWithRetry(() => import("./Pages/Admin/AdminCompletedOrders"));
const AdminCancelledOrders = lazyWithRetry(() => import("./Pages/Admin/AdminCancelledOrders"));
const AdminDiscountCodes = lazyWithRetry(() => import("./Pages/Admin/AdminDiscountCodes"));
const AdminCampaigns = lazyWithRetry(() => import("./Pages/Admin/AdminCampaigns"));
const AdminCreateOrderPage = lazyWithRetry(() => import("./Pages/Admin/AdminCreateOrderPage"));
const IntellectualProperty = lazyWithRetry(
  () => import("./Pages/Legal/IntellectualProperty"),
);
const PrivacyPolicy = lazyWithRetry(() => import("./Pages/Legal/PrivacyPolicy"));
const TermsAndConditions = lazyWithRetry(
  () => import("./Pages/Legal/TermsAndConditions"),
);
const RefundPolicy = lazyWithRetry(() => import("./Pages/Legal/RefundPolicy"));
const ShippingPolicy = lazyWithRetry(() => import("./Pages/Legal/ShippingPolicy"));
const ComplaintsPolicy = lazyWithRetry(() => import("./Pages/Legal/ComplaintsPolicy"));
const VerifyEmail = lazyWithRetry(() => import("./Pages/Auth/VerifyEmail"));
const ComplaintsSuggestionsPage = lazyWithRetry(() => import("./Pages/ComplaintsSuggestionsPage"));
const FAQsPage = lazyWithRetry(() => import("./Pages/FAQsPage"));
const BlogPage = lazyWithRetry(() => import("./Pages/Blog/BlogPage"));
const BlogArticle = lazyWithRetry(() => import("./Pages/Blog/BlogArticle"));
const NotFound = lazyWithRetry(() => import("./Pages/NotFound"));

// Memoized Suspense wrapper to avoid re-creating fallback on every render
const SuspensePage = memo(({ children }) => (
  <Suspense fallback={<Loader />}>{children}</Suspense>
));
SuspensePage.displayName = "SuspensePage";

function ScrollToTopOnRouteChange() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const timer = setTimeout(() => {
        const element = document.querySelector(hash);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      }, 60);
      return () => clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname, hash]);

  return null;
}

const AppContent = () => {
  const { pathname } = useLocation();

  // Dynamically import react-toastify CSS (deferred)
  useEffect(() => {
    import("react-toastify/dist/ReactToastify.css");
  }, []);

  // Clear chunk reload flag on successful navigation
  useEffect(() => {
    sessionStorage.removeItem("chunk_reload");
    sessionStorage.removeItem("chunk_error_reload");
  }, [pathname]);

  return (
    <ErrorBoundary resetKey={pathname}>
      <ScrollToTopOnRouteChange />
      <UrlNormalizer />
      <GoogleAnalyticsTracker />
      <HelmetProvider>
        <NotificationProvider>
          <UnreadMessagesProvider>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route
                    index
                    element={
                      <SuspensePage>
                        <Home />
                      </SuspensePage>
                    }
                  />
                  {/* Legacy public aliases → canonical routes (client replace) */}
                  <Route path="all-services" element={<Navigate to="/category/all-services" replace />} />
                  <Route path="signup" element={<Navigate to="/auth/signup" replace />} />
                  <Route path="signin" element={<Navigate to="/auth/signin" replace />} />
                  <Route path="login" element={<Navigate to="/auth/signin" replace />} />
                  <Route path="register" element={<Navigate to="/auth/signup" replace />} />
                  <Route
                    path="auth/signin"
                    element={
                      <SuspensePage>
                        <SignIn />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="auth/signup"
                    element={
                      <SuspensePage>
                        <SignUp />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="auth/forget-password"
                    element={
                      <SuspensePage>
                        <ForgetPassword />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="auth/reset-password"
                    element={
                      <SuspensePage>
                        <ResetPassword />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="verify-email"
                    element={
                      <SuspensePage>
                        <VerifyEmail />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="user/:username"
                    element={
                      <SuspensePage>
                        <Profile />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="service/create"
                    element={
                      <SuspensePage>
                        <CreateService />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="service/:id"
                    element={
                      <SuspensePage>
                        <ServiceDetails />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="category/:categoryId"
                    element={
                      <SuspensePage>
                        <CategoryPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="search"
                    element={
                      <SuspensePage>
                        <SearchResultsPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="favorites"
                    element={
                      <SuspensePage>
                        <FavoritesPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="categories"
                    element={
                      <SuspensePage>
                        <MainCategory />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="service/edit/:id"
                    element={
                      <SuspensePage>
                        <EditService />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="chat/:chatId"
                    element={
                      <SuspensePage>
                        <ChatPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="messages"
                    element={
                      <SuspensePage>
                        <InboxPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="payment-success"
                    element={
                      <SuspensePage>
                        <PaymentSuccess />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="payment-failed"
                    element={
                      <SuspensePage>
                        <PaymentFailed />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="deferred-payment/:orderId"
                    element={
                      <SuspensePage>
                        <DeferredPaymentPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="orders"

                    element={
                      <SuspensePage>
                        <OrdersPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="orders/incoming"
                    element={
                      <SuspensePage>
                        <SellerIncomingOrders />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="copyright"
                    element={
                      <SuspensePage>
                        <IntellectualProperty />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="privacy"
                    element={
                      <SuspensePage>
                        <PrivacyPolicy />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="terms"
                    element={
                      <SuspensePage>
                        <TermsAndConditions />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="refund-policy"
                    element={
                      <SuspensePage>
                        <RefundPolicy />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="shipping-policy"
                    element={
                      <SuspensePage>
                        <ShippingPolicy />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="complaints-policy"
                    element={
                      <SuspensePage>
                        <ComplaintsPolicy />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="faqs"
                    element={
                      <SuspensePage>
                        <FAQsPage />
                      </SuspensePage>
                    }
                  />
                  <Route path="faq" element={<Navigate to="/faqs" replace />} />
                  {/* Legacy route for order chat */}
                  <Route
                    path="orders/:orderId/chat"
                    element={
                      <SuspensePage>
                        <ChatPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="wallet"
                    element={
                      <SuspensePage>
                        <WalletPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="notifications"
                    element={
                      <SuspensePage>
                        <NotificationsPage />
                      </SuspensePage>
                    }
                  />
                  {/* Admin Routes */}
                  <Route
                    path="admin/notifications"
                    element={
                      <SuspensePage>
                        <AdminNotificationsPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/order/:orderId"
                    element={
                      <SuspensePage>
                        <AdminOrderChatPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/dashboard"
                    element={
                      <SuspensePage>
                        <AdminDashboard />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/services"
                    element={
                      <SuspensePage>
                        <AdminServicesPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/ongoing-orders"
                    element={
                      <SuspensePage>
                        <AdminOngoingOrders />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/completed-orders"
                    element={
                      <SuspensePage>
                        <AdminCompletedOrders />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/cancelled-orders"
                    element={
                      <SuspensePage>
                        <AdminCancelledOrders />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/discount-codes"
                    element={
                      <SuspensePage>
                        <AdminDiscountCodes />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/campaigns"
                    element={
                      <SuspensePage>
                        <AdminCampaigns />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/users"
                    element={
                      <SuspensePage>
                        <AdminUsersPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/create-order"
                    element={
                      <SuspensePage>
                        <AdminCreateOrderPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="admin/problem-reports"
                    element={
                      <SuspensePage>
                        <AdminProblemReportsPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="community"
                    element={
                      <SuspensePage>
                        <CommunityPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="missing-services"
                    element={
                      <SuspensePage>
                        <MissingServicesPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="community/:postId"
                    element={
                      <SuspensePage>
                        <PostDetails type="community" />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="missing-services/:postId"
                    element={
                      <SuspensePage>
                        <PostDetails type="missing-services" />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="about"
                    element={
                      <SuspensePage>
                        <AboutPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="contact"
                    element={
                      <SuspensePage>
                        <ContactPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="blog"
                    element={
                      <SuspensePage>
                        <BlogPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="blog/:slug"
                    element={
                      <SuspensePage>
                        <BlogArticle />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="complaints-suggestions"
                    element={
                      <SuspensePage>
                        <ComplaintsSuggestionsPage />
                      </SuspensePage>
                    }
                  />
                  <Route
                    path="*"
                    element={
                      <SuspensePage>
                        <NotFound />
                      </SuspensePage>
                    }
                  />
                </Route>
              </Routes>
              <Suspense fallback={null}>
                <LazyToastContainer position="bottom-right" rtl />
              </Suspense>
            </UnreadMessagesProvider>
          </NotificationProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
};

// Wrapper to ensure useLocation is available inside Router context
const App = () => <AppContent />;

export default App;

